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
    fetchDevisList(pageSize, page * pageSize).then((res) => {
      if (cancelled) return;
      setRecords(res.data ?? []);
      setTotal(res.total);
      setLoading(false);
    }).catch(() => {
      if (cancelled) return;
      setRecords([]);
      setLoading(false);
    });
    return () => { cancelled = true; };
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
          <Image src="/logo.png" alt="MF Nanterre" width={150} height={38} />
        </Link>
      </header>

      <main className="workspace">
        <div className="content">
          <div className="page-intro">
            <div>
              <h1>Historique des devis</h1>
              <p>{total} devis enregistré{total !== 1 ? "s" : ""}</p>
            </div>
            <Link href="/" className="secondary-button">
              Nouveau devis
            </Link>
          </div>

          <div className="form-card">
            <div style={{ marginBottom: 20 }}>
              <input
                type="text"
                placeholder="Rechercher par nom, prénom ou opérateur..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: "100%",
                  height: 47,
                  padding: "0 14px",
                  border: "1px solid #dce1e9",
                  borderRadius: 7,
                  fontSize: 15,
                  outline: "none",
                }}
              />
            </div>

            {loading ? (
              <div className="loading">Chargement...</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">Aucun devis trouvé.</div>
            ) : (
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 14,
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "2px solid var(--line)",
                      textAlign: "left",
                    }}
                  >
                    <th style={{ padding: "10px 8px", fontWeight: 700 }}>
                      Date
                    </th>
                    <th style={{ padding: "10px 8px", fontWeight: 700 }}>
                      Nom
                    </th>
                    <th style={{ padding: "10px 8px", fontWeight: 700 }}>
                      Prénom
                    </th>
                    <th style={{ padding: "10px 8px", fontWeight: 700 }}>
                      Opérateur
                    </th>
                    <th
                      style={{
                        padding: "10px 8px",
                        fontWeight: 700,
                        textAlign: "right",
                      }}
                    >
                      Montant
                    </th>
                    <th
                      style={{
                        padding: "10px 8px",
                        fontWeight: 700,
                        textAlign: "right",
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr
                      key={r.id}
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      <td style={{ padding: "12px 8px", whiteSpace: "nowrap" }}>
                        {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td style={{ padding: "12px 8px", fontWeight: 600 }}>
                        {r.nom}
                      </td>
                      <td style={{ padding: "12px 8px" }}>{r.prenom}</td>
                      <td
                        style={{
                          padding: "12px 8px",
                          color: "var(--muted)",
                          maxWidth: 200,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {r.operateur}
                      </td>
                      <td
                        style={{
                          padding: "12px 8px",
                          textAlign: "right",
                          fontWeight: 700,
                        }}
                      >
                        {formatEuros(r.montant)}
                      </td>
                      <td
                        style={{
                          padding: "12px 8px",
                          textAlign: "right",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <a
                          href={getDevisPdfUrl(r.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "var(--accent)",
                            fontWeight: 600,
                            textDecoration: "none",
                            marginRight: 12,
                          }}
                        >
                          PDF
                        </a>
                        <button
                          onClick={() => handleDelete(r.id)}
                          style={{
                            border: "none",
                            background: "none",
                            color: "#b4443d",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: 13,
                          }}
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
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 20,
                }}
              >
                <button
                  className="secondary-button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Précédent
                </button>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontSize: 14,
                    color: "var(--muted)",
                  }}
                >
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
