import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDevisGeneration } from "../useDevisGeneration";
import type { FormData } from "../../lib/types";

vi.mock("../../lib/api", () => ({
  fetchDevisPdf: vi.fn(),
}));
vi.mock("../../lib/download", () => ({
  downloadBlob: vi.fn(),
}));

import { fetchDevisPdf } from "../../lib/api";
import { downloadBlob } from "../../lib/download";

const validData: FormData = {
  initiales: "JD",
  civilite: "M",
  nom: "DUPONT",
  nomNaissance: "",
  prenom: "Jean",
  dateNaissance: "",
  dateDeces: "",
  heureDeces: "",
  villeDeces: "Nanterre",
  codePostal: "92000",
  tailleDefunt: "",
  epaulement: "",
  coudeACoude: "",
  epaisseur: "",
  dateAdmission: "",
  heureAdmission: "",
  dateDepart: "",
  heureDepart: "",
  operateur: "",
  paiementChequeDepart: false,
  tresGrand: false,
  arriveeNuit: false,
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useDevisGeneration", () => {
  it("starts with no status and not submitting", () => {
    const { result } = renderHook(() => useDevisGeneration());
    expect(result.current.status).toBeNull();
    expect(result.current.isSubmitting).toBe(false);
  });

  it("sets error when validation fails", async () => {
    const { result } = renderHook(() => useDevisGeneration());
    let success: boolean;
    await act(async () => {
      success = await result.current.generateDevis(
        { ...validData, nom: "" },
        { P01: true },
      );
    });
    expect(success!).toBe(false);
    expect(result.current.status?.type).toBe("error");
  });

  it("generates PDF and downloads on success", async () => {
    const blob = new Blob(["pdf"]);
    vi.mocked(fetchDevisPdf).mockResolvedValue(blob);
    const { result } = renderHook(() => useDevisGeneration());
    let success: boolean;
    await act(async () => {
      success = await result.current.generateDevis(validData, { P01: true });
    });
    expect(success!).toBe(true);
    expect(fetchDevisPdf).toHaveBeenCalled();
    expect(downloadBlob).toHaveBeenCalledWith(
      blob,
      "devis_DUPONT_Jean.pdf",
      "application/pdf",
    );
    expect(result.current.status?.type).toBe("success");
  });

  it("sets error on fetch failure", async () => {
    vi.mocked(fetchDevisPdf).mockRejectedValue(new Error("API down"));
    const { result } = renderHook(() => useDevisGeneration());
    await act(async () => {
      await result.current.generateDevis(validData, { P01: true });
    });
    expect(result.current.status?.type).toBe("error");
    expect(result.current.status?.message).toBe("API down");
  });

  it("sets generic error for non-Error throws", async () => {
    vi.mocked(fetchDevisPdf).mockRejectedValue("string error");
    const { result } = renderHook(() => useDevisGeneration());
    await act(async () => {
      await result.current.generateDevis(validData, { P01: true });
    });
    expect(result.current.status?.message).toBe("Une erreur est survenue.");
  });

  it("prevents concurrent calls", async () => {
    let resolveFirst: (value: Blob) => void;
    vi.mocked(fetchDevisPdf).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const { result } = renderHook(() => useDevisGeneration());
    let firstDone: Promise<boolean>;
    act(() => {
      firstDone = result.current.generateDevis(validData, { P01: true });
    });

    let secondResult: boolean;
    await act(async () => {
      secondResult = await result.current.generateDevis(validData, {
        P01: true,
      });
    });
    expect(secondResult!).toBe(false);

    await act(async () => {
      resolveFirst!(new Blob(["pdf"]));
      await firstDone;
    });
    expect(fetchDevisPdf).toHaveBeenCalledTimes(1);
  });

  it("setStatus allows manual status change", () => {
    const { result } = renderHook(() => useDevisGeneration());
    act(() => result.current.setStatus({ type: "error", message: "manual" }));
    expect(result.current.status?.message).toBe("manual");
  });
});
