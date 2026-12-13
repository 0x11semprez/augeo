"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useReducer, useState } from "react";
import {
  deleteDevis,
  fetchDevisList,
  getDevisPdfUrl,
  type DevisRecord,
} from "../lib/api";
import { formatEuros } from "../lib/format";

const pageSize = 20;

export default function HistoriquePage() {
  const [records, setRecords] = useState<DevisRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [version, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let cancelled = false;
    fetchDevisList(pageSize, page * pageSize)
      .then((res) => {
        if (cancelled) return;
        setRecords(res.data ?? []);
        setTotal(res.total);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setRecords([]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, version]);

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce devis ?")) return;
    try {
      await deleteDevis(id);
      bump();
    } catch {
      alert("Erreur lors de la suppression.");
    }
  };

  const filtered = records.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.nom.toLowerCase().includes(q) ||
      r.prenom.toLowerCase().includes(q) ||
      r.operateur.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link href="/">
          <Image src="/ogf-logo-black.png" alt="OGF" width={120} height={62} />
        </Link>
      </header>

      <main className="workspace">
        <div className="content">
          <div className="page-intro">
            <div>
              <h1>Historique des devis</h1>
              <p>
                {total} devis enregistré{total !== 1 ? "s" : ""}
              </p>
            </div>
            <Link href="/" className="secondary-button">
              Nouveau devis
            </Link>
          </div>

          <div className="form-card">
            <input
              type="text"
              className="historique-search"
              placeholder="Rechercher par nom, prénom ou opérateur..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {loading ? (
              <div className="loading">Chargement...</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">Aucun devis trouvé.</div>
            ) : (
              <table className="historique-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Nom</th>
                    <th>Prénom</th>
                    <th>Opérateur</th>
                    <th className="align-right">Montant</th>
                    <th className="align-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td className="cell-date">
                        {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="cell-nom">{r.nom}</td>
                      <td>{r.prenom}</td>
                      <td className="cell-operateur">{r.operateur}</td>
                      <td className="cell-montant">{formatEuros(r.montant)}</td>
                      <td className="cell-actions">
                        <a
                          href={getDevisPdfUrl(r.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="action-pdf"
                        >
                          PDF
                        </a>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="action-delete"
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="secondary-button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Précédent
                </button>
                <span className="pagination-info">
                  {page + 1} / {totalPages}
                </span>
                <button
                  className="secondary-button"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Suivant
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
