import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReferenceData } from "../useReferenceData";

vi.mock("../../lib/api", () => ({
  fetchPrestations: vi.fn(),
  fetchOperateurs: vi.fn(),
  fetchVilles: vi.fn(),
}));

import { fetchOperateurs, fetchPrestations, fetchVilles } from "../../lib/api";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useReferenceData", () => {
  it("loads prestations on mount", async () => {
    const data = [{ Code: "P01", Libelle: "Test", PrixTTC: 100 }];
    vi.mocked(fetchPrestations).mockResolvedValue(data);
    vi.mocked(fetchOperateurs).mockResolvedValue([]);
    vi.mocked(fetchVilles).mockResolvedValue([]);

    const onSingleVille = vi.fn();
    const { result } = renderHook(() =>
      useReferenceData("00000", onSingleVille),
    );

    await waitFor(() =>
      expect(result.current.isLoadingPrestations).toBe(false),
    );
    expect(result.current.prestations).toEqual(data);
  });

  it("sets error when prestations fail", async () => {
    vi.mocked(fetchPrestations).mockRejectedValue(new Error("fail"));
    vi.mocked(fetchOperateurs).mockResolvedValue([]);
    vi.mocked(fetchVilles).mockResolvedValue([]);

    const onSingleVille = vi.fn();
    const { result } = renderHook(() =>
      useReferenceData("00000", onSingleVille),
    );

    await waitFor(() => expect(result.current.prestationsError).toBeTruthy());
  });

  it("loads operateurs on mount", async () => {
    vi.mocked(fetchPrestations).mockResolvedValue([]);
    const ops = [{ nom: "Martin", email: "m@test.fr", telephone: "01" }];
    vi.mocked(fetchOperateurs).mockResolvedValue(ops);
    vi.mocked(fetchVilles).mockResolvedValue([]);

    const onSingleVille = vi.fn();
    const { result } = renderHook(() =>
      useReferenceData("00000", onSingleVille),
    );

    await waitFor(() => expect(result.current.operateurs).toEqual(ops));
  });

  it("fetches villes for a 5-digit code", async () => {
    vi.mocked(fetchPrestations).mockResolvedValue([]);
    vi.mocked(fetchOperateurs).mockResolvedValue([]);
    vi.mocked(fetchVilles).mockResolvedValue(["Nanterre", "Rueil"]);

    const onSingleVille = vi.fn();
    const { result } = renderHook(() =>
      useReferenceData("92000", onSingleVille),
    );

    await waitFor(() =>
      expect(result.current.villeSuggestions).toEqual(["Nanterre", "Rueil"]),
    );
  });

  it("calls onSingleVille when exactly one ville", async () => {
    vi.mocked(fetchPrestations).mockResolvedValue([]);
    vi.mocked(fetchOperateurs).mockResolvedValue([]);
    vi.mocked(fetchVilles).mockResolvedValue(["Nanterre"]);
    const onSingleVille = vi.fn();

    renderHook(() => useReferenceData("92000", onSingleVille));

    await waitFor(() =>
      expect(onSingleVille).toHaveBeenCalledWith("Nanterre"),
    );
  });

  it("does not fetch villes for invalid code", () => {
    vi.mocked(fetchPrestations).mockResolvedValue([]);
    vi.mocked(fetchOperateurs).mockResolvedValue([]);

    const onSingleVille = vi.fn();
    renderHook(() => useReferenceData("123", onSingleVille));

    expect(fetchVilles).not.toHaveBeenCalled();
  });

  it("returns empty suggestions when code does not match cached code", async () => {
    vi.mocked(fetchPrestations).mockResolvedValue([]);
    vi.mocked(fetchOperateurs).mockResolvedValue([]);
    vi.mocked(fetchVilles).mockResolvedValue(["Paris"]);

    const onSingleVille = vi.fn();
    const { result, rerender } = renderHook(
      ({ code }: { code: string }) =>
        useReferenceData(code, onSingleVille),
      { initialProps: { code: "92000" } },
    );

    await waitFor(() =>
      expect(result.current.villeSuggestions).toEqual(["Paris"]),
    );

    rerender({ code: "7500" });
    expect(result.current.villeSuggestions).toEqual([]);
  });
});
