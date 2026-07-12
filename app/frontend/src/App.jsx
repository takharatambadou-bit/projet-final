import { useEffect, useState } from 'react';

export default function App() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // L'appel passe par le serveur Express du frontend, qui proxifie
    // vers le Service Kubernetes du backend (jamais d'IP de pod en dur).
    fetch('/api/items')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="container">
      <h1>Projet Final — Kubernetes</h1>
      <p>Frontend React servi par un pod, communiquant avec le backend via le Service interne du cluster.</p>

      <h2>Données reçues du backend :</h2>
      {error && <p className="error">Erreur lors de l'appel API : {error}</p>}
      {!items && !error && <p>Chargement...</p>}
      {items && (
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
