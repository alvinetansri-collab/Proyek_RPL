/**
 * Project Review Test Suite:
 * 1. Bug Fix: Validasi penolakan tanggal masa depan & tanggal kalender tidak valid (2026-02-31)
 * 2. Small Feature: Kalkulasi metrik total luas lahan (totalLandArea) di Dashboard
 */

import test from "node:test";
import assert from "node:assert";
import { DocumentStatus } from "../../packages/shared/src/enums/DocumentStatus.ts";
import {
  calculateDashboardMetrics,
  validateOwnershipTransfer,
  isValidNonFutureDate,
} from "../../packages/shared/src/features/feature-2-completeness-timeline/completenessEvaluator.ts";
import { validateDocumentAttachment } from "../../packages/shared/src/features/feature-3-document-management/documentManager.ts";

test("Project Review - Bug Fix: validateDocumentAttachment menolak tanggal terbit di masa depan", () => {
  const res = validateDocumentAttachment({
    documentType: "Sertifikat Hak Milik",
    documentNumber: "SHM-FUTURE-001",
    documentDate: "2099-12-31",
  });
  assert.strictEqual(res.isValid, false);
  assert.ok(res.errors.some((e) => e.includes("masa depan")));
});

test("Project Review - Bug Fix: validateDocumentAttachment menolak tanggal kalender tidak valid (2026-02-31)", () => {
  const res = validateDocumentAttachment({
    documentType: "Akta Jual Beli",
    documentNumber: "AJB-INVALID-002",
    documentDate: "2026-02-31",
  });
  assert.strictEqual(res.isValid, false);
  assert.ok(res.errors.some((e) => e.includes("tidak valid")));
});

test("Project Review - Bug Fix: validateOwnershipTransfer menolak tanggal mutasi di masa depan", () => {
  const res = validateOwnershipTransfer(
    {
      transferType: "Akta Jual Beli (AJB)",
      transferDate: "2099-01-01",
      newOwnerName: "Pemilik Baru",
    },
    "Pemilik Lama"
  );
  assert.strictEqual(res.isValid, false);
  assert.ok(res.errors.some((e) => e.includes("masa depan")));
});

test("Project Review - Bug Fix: isValidNonFutureDate menolak 31 April dan menerima tanggal valid", () => {
  assert.strictEqual(isValidNonFutureDate("2026-04-31").isValid, false);
  assert.strictEqual(isValidNonFutureDate("2025-11-20").isValid, true);
});

test("Project Review - Small Feature: calculateDashboardMetrics menghitung totalLandArea secara akurat", () => {
  const metrics = calculateDashboardMetrics([
    { CompletenessStatus: DocumentStatus.COMPLETE, LandArea: 450 },
    { CompletenessStatus: DocumentStatus.NEEDS_REVIEW, LandArea: 1200 },
    { CompletenessStatus: DocumentStatus.INCOMPLETE, LandArea: 320 },
  ]);
  assert.strictEqual(metrics.totalLandArea, 1970);
});

test("Project Review - Small Feature: calculateDashboardMetrics mengabaikan LandArea kosong atau negatif", () => {
  const metrics = calculateDashboardMetrics([
    { CompletenessStatus: DocumentStatus.COMPLETE, LandArea: 500 },
    { CompletenessStatus: DocumentStatus.INCOMPLETE, LandArea: -100 },
    { CompletenessStatus: DocumentStatus.INCOMPLETE },
  ]);
  assert.strictEqual(metrics.totalLandArea, 500);
});
