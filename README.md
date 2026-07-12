# Projet Final — Déploiement Kubernetes d'une application Web (Frontend + Backend)

## 1. Architecture

```
Navigateur
   │  http://<IP_NOEUD>:<NodePort>   (ou kubectl port-forward en local)
   ▼
[ Service frontend-service (NodePort 30080 → 8080) ]
   │
   ▼
[ Deployment frontend (2 pods, serveur Express + build React) ]
   │  appel serveur → serveur, via le Service K8s du backend
   │  http://backend-service:3001  (DNS interne du cluster)
   ▼
[ Service backend-service (ClusterIP, port 3001) ]
   │
   ▼
[ Deployment backend (2 pods, API Express) ]
```

- **Backend** (Node.js / Express) : expose `/api/items`, `/api/hello` (endpoints métier) et
  `/api/health` (health check utilisé par les probes).
- **Frontend** (React + Vite, build statique) : servi par un petit serveur Express embarqué
  dans le pod, qui fait deux choses :
  1. sert les fichiers statiques buildés par Vite (`dist/`) ;
  2. proxifie toutes les requêtes `/api/*` faites par le navigateur vers le backend, **via
     le Service Kubernetes du backend** (`http://backend-service:3001`), jamais via une IP
     de pod. C'est ce proxy serveur qui matérialise la flèche "appel API interne" du schéma
     ci-dessus.
- Le frontend est exposé à l'extérieur du cluster via un `Service` de type `NodePort`
  (port 30080), donc accessible sans `kubectl port-forward` manuel sur un cluster classique
  (voir section 6 pour la nuance en environnement Docker Desktop / kind).
- La configuration (URL du backend, ports) est injectée via des `ConfigMap` dédiées à chaque
  service. Un `Secret` d'exemple (`backend-secret`) illustre l'injection de données sensibles
  sans jamais les coder en dur dans l'image ou les manifests en clair (la valeur fournie est
  une valeur de démonstration, à remplacer en conditions réelles).

## 2. Structure du dépôt

```
projet-final/
├── app/
│   ├── backend/      (code source Express + Dockerfile)
│   └── frontend/     (code source React/Vite + serveur Express + Dockerfile)
├── k8s/              (tous les manifests YAML, numérotés dans l'ordre d'application)
├── docs/
│   └── screenshot-app.png   (capture d'écran de l'application fonctionnelle)
└── README.md
```

## 3. Build et push des images

### Option A — Test local (Docker Desktop avec Kubernetes intégré)

C'est la méthode utilisée pour valider ce projet (voir capture d'écran en section 7).

```bash
# Backend
cd app/backend
docker build -t projet-final-backend:latest .

# Frontend
cd ../frontend
docker build -t projet-final-frontend:latest .
```

Avec Docker Desktop + Kubernetes activé (option "Use containerd for pulling and storing
images" cochée dans Settings → General), les images buildées localement sont directement
visibles par le cluster : **pas besoin de les pousser sur un registre**. Les manifests
`k8s/03-backend-deployment.yaml` et `k8s/06-frontend-deployment.yaml` sont déjà configurés
pour ce cas avec :

```yaml
image: projet-final-backend:latest   # (ou projet-final-frontend:latest)
imagePullPolicy: Never
```

### Option B — Déploiement sur un cluster distant (registre externe)

Remplacer `<REGISTRY>` par votre registre (Docker Hub, GHCR, registre local, etc.), par
exemple `ghcr.io/mon-user` ou `docker.io/mon-user`.

```bash
# Backend
cd app/backend
docker build -t <REGISTRY>/projet-final-backend:latest .
docker push <REGISTRY>/projet-final-backend:latest

# Frontend
cd ../frontend
docker build -t <REGISTRY>/projet-final-frontend:latest .
docker push <REGISTRY>/projet-final-frontend:latest
```

Puis, dans `k8s/03-backend-deployment.yaml` et `k8s/06-frontend-deployment.yaml`, remplacer :

```yaml
image: projet-final-backend:latest
imagePullPolicy: Never
```

par :

```yaml
image: <REGISTRY>/projet-final-backend:latest
imagePullPolicy: Always
```

(idem pour le frontend).

## 4. Déploiement sur Kubernetes

```bash
kubectl apply -f k8s/
```

Les fichiers sont numérotés (`00-` à `07-`) pour garantir que le Namespace, les
ConfigMap/Secret sont créés avant les Deployments qui les consomment.

Vérifier que tout est démarré :

```bash
kubectl get pods -n projet-final
kubectl get svc -n projet-final
```

Tous les pods doivent passer à l'état `Running` / `Ready` (2/2 réplicas backend + 2/2
réplicas frontend).

## 5. Accès à l'application

### Cluster classique (cloud, VM, etc.)

Récupérer l'IP d'un nœud du cluster (`kubectl get nodes -o wide`), puis ouvrir dans un
navigateur :

```
http://<IP_NOEUD>:30080
```

### Cluster local Docker Desktop / kind

Le mapping direct du NodePort sur `localhost` n'est pas toujours automatique avec un cluster
kind (celui utilisé par Docker Desktop). La méthode fiable en local est :

```bash
kubectl port-forward -n projet-final svc/frontend-service 8080:80
```

Puis ouvrir :

```
http://localhost:8080
```

Dans les deux cas, la page React s'affiche et déclenche un appel à `/api/items`, relayé par
le serveur du frontend vers le backend via le Service interne — la liste d'éléments retournée
par l'API s'affiche alors à l'écran.

## 6. Vérification des probes

```bash
kubectl describe pod <nom-du-pod> -n projet-final
```

Regarder la section `Events` : seuls des événements `Normal` doivent apparaître une fois le
pod stabilisé. Un `Warning Unhealthy` ponctuel dans les toutes premières secondes après le
démarrage d'un pod est normal (le serveur Node.js met une fraction de seconde à démarrer
avant que la readiness probe ne réussisse) ; ce n'est un problème que s'il persiste au-delà
du démarrage initial.

## 7. Capture d'écran

Application fonctionnelle, déployée sur Kubernetes (Docker Desktop) et accédée via
`kubectl port-forward` :

![Application fonctionnelle](docs/screenshot-app.png)

La liste affichée (Kubernetes, Docker, Node.js, React) est bien récupérée depuis l'API du
backend via l'appel proxifié `/api/items`.

## 8. Notes techniques

- Images de base légères : `node:20-slim` pour les deux services, build multi-stage pour
  le frontend (étape de build Vite séparée de l'image finale).
- Labels cohérents (`app`, `tier`) réutilisés entre les `Deployment` et les `selector` des
  `Service` correspondants.
- `resources.requests` / `resources.limits`, `readinessProbe` et `livenessProbe` définis sur
  les deux Deployments.
- Aucune donnée sensible en clair : toute configuration passe par `ConfigMap` (URL du
  backend, ports) ou `Secret` (jeton d'exemple).
- Testé de bout en bout avec Docker Desktop (Windows) + Kubernetes intégré (moteur kind,
  option "containerd image store" activée) : build local des deux images, déploiement via
  `kubectl apply -f k8s/`, accès via `kubectl port-forward`.
