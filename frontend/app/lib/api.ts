import { apiUrl } from "./constants";
import { formatFrenchDate, formatFrenchTime, todayFR } from "./format";
import type { FormData, Operateur, Prestation } from "./types";

export interface DevisRecord {
  id: string;
  nom: string;
  prenom: string;
  civilite: string;
  operateur: string;
  villeDeces: string;
  codePostal: string;
  montant: number;
  createdAt: string;
}

export interface DevisListResponse {
  data: DevisRecord[];
  total: number;
}

export async function fetchPrestations(): Promise<Prestation[]> {
  const response = await fetch(`${apiUrl}/api/prestations`);
  if (!response.ok) throw new Error("prestations");
  return response.json();
}

export async function fetchOperateurs(): Promise<Operateur[]> {
  const response = await fetch(`${apiUrl}/api/operateurs`);
  if (!response.ok) throw new Error("operateurs");
  return response.json();
}

export async function fetchVilles(codePostal: string): Promise<string[]> {
  const response = await fetch(`${apiUrl}/api/villes?codePostal=${codePostal}`);
  return response.ok ? response.json() : [];
}

/**
 * Posts the form and returns the devis PDF.
 * Dates and times are converted to the French formats the API expects.
 */
export async function fetchDevisPdf(
  data: FormData,
  prestations: Record<string, number>,
): Promise<Blob> {
  const response = await fetch(`${apiUrl}/api/devis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      dateCommande: todayFR(),
      dateNaissance: formatFrenchDate(data.dateNaissance),
      dateDeces: formatFrenchDate(data.dateDeces),
      heureDeces: formatFrenchTime(data.heureDeces),
      dateAdmission: formatFrenchDate(data.dateAdmission),
      heureAdmission: formatFrenchTime(data.heureAdmission),
      dateDepart: formatFrenchDate(data.dateDepart),
      heureDepart: formatFrenchTime(data.heureDepart),
      prestations,
    }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error ?? "La génération du devis a échoué.");
  }
  return response.blob();
}

export async function fetchDevisList(
  limit = 50,
  offset = 0,
): Promise<DevisListResponse> {
  const response = await fetch(
    `${apiUrl}/api/devis?limit=${limit}&offset=${offset}`,
  );
  if (!response.ok) throw new Error("Impossible de charger l'historique.");
  return response.json();
}

export async function deleteDevis(id: string): Promise<void> {
  const response = await fetch(`${apiUrl}/api/devis/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Impossible de supprimer le devis.");
}

export function getDevisPdfUrl(id: string): string {
  return `${apiUrl}/api/devis/${id}`;
}
