import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  validateUsername,
  isDemoAuthEnabled,
  deriveUsernameFromFullName,
} from "../src/lib/auth/localSession";
import { userRepository } from "../src/lib/db/repositories/userRepository";
import { measurementRepository } from "../src/lib/db/repositories/measurementRepository";
import { compareBrandsForUser } from "../src/lib/sizing/crossBrandAnalyzer";
import { normaliseBodyMeasurements } from "../src/lib/sizing/recommendationEngine";

describe("FITLY Name + Password Authentication & Profile Updates Suite", () => {
  it("1. Validates username format, full-name derivation, and FITLY_AUTH_MODE=demo guard", () => {
    assert.equal(validateUsername("darshan_fit").isValid, true);
    assert.equal(validateUsername("ab").isValid, false);
    assert.equal(validateUsername("user@email.com").isValid, false);
    assert.equal(deriveUsernameFromFullName("Darshan Prabhu"), "darshan_prabhu");

    const prevMode = process.env.FITLY_AUTH_MODE;
    process.env.FITLY_AUTH_MODE = "demo";
    assert.equal(isDemoAuthEnabled(), true);
    process.env.FITLY_AUTH_MODE = "production";
    assert.equal(isDemoAuthEnabled(), false);
    process.env.FITLY_AUTH_MODE = prevMode;
  });

  it("2. Hashes and verifies passwords using salted scrypt", () => {
    const hash = hashPassword("StrongPass!123");
    assert.ok(hash.startsWith("scrypt$"));
    assert.equal(verifyPassword("StrongPass!123", hash), true);
    assert.equal(verifyPassword("WrongPass!123", hash), false);
  });

  it("3. Signs and verifies HMAC session tokens and rejects tampering", () => {
    const token = signSessionToken("usr-123", "darshan_fit");
    const verified = verifySessionToken(token);
    assert.deepEqual(verified, { userId: "usr-123", username: "darshan_fit" });
    assert.equal(verifySessionToken(`${token}tamper`), null);
  });

  it("4. Registers unique username user and rejects duplicate lookup", async () => {
    const pwdHash = hashPassword("FitlyUser!99");
    const created = await userRepository.createUsernameUser({
      username: "UniqueShopper01",
      fullName: "UniqueShopper01",
      passwordHash: pwdHash,
    });
    assert.equal(created.username, "uniqueshopper01");
    assert.equal(created.email, null);

    const found = await userRepository.getProfileByUsername("uniqueshopper01");
    assert.ok(found);
    assert.equal(found?.id, created.id);
    assert.equal(verifyPassword("FitlyUser!99", found?.password_hash), true);
  });

  it("5. Isolates user measurements and recalculates cross-brand recommendations on update", async () => {
    const userA = await userRepository.createUsernameUser({
      username: "UserAlphaFit",
      fullName: "UserAlphaFit",
      passwordHash: hashPassword("AlphaPass!1"),
    });
    const userB = await userRepository.createUsernameUser({
      username: "UserBetaFit",
      fullName: "UserBetaFit",
      passwordHash: hashPassword("BetaPass!1"),
    });

    await measurementRepository.upsertMeasurements(userA.id, {
      chest_cm: 94,
      shoulder_width_cm: 43,
      measurement_unit: "cm",
    });
    await measurementRepository.upsertMeasurements(userB.id, {
      chest_cm: 112,
      shoulder_width_cm: 48,
      measurement_unit: "cm",
    });

    const rowA1 = await measurementRepository.getMeasurementsByUserId(userA.id);
    const rowB1 = await measurementRepository.getMeasurementsByUserId(userB.id);
    assert.equal(rowA1?.chest_cm, 94);
    assert.equal(rowB1?.chest_cm, 112);

    const before = compareBrandsForUser({
      body: normaliseBodyMeasurements({
        id: rowA1!.id,
        updated_at: rowA1!.updated_at,
        chest_cm: rowA1!.chest_cm,
        waist_cm: rowA1!.waist_cm,
        hips_cm: rowA1!.hips_cm,
        shoulder_width_cm: rowA1!.shoulder_width_cm,
        neck_cm: null,
        sleeve_length_cm: null,
        inseam_cm: null,
        thigh_cm: null,
        height_cm: null,
        measurement_unit: "cm",
      }),
      categorySlug: "t-shirts",
      fitPreference: "Regular",
    });

    // Update User A chest from 94cm to 108cm
    const rowA2 = await measurementRepository.upsertMeasurements(userA.id, {
      chest_cm: 108,
      shoulder_width_cm: 46,
      measurement_unit: "cm",
    });

    const after = compareBrandsForUser({
      body: normaliseBodyMeasurements({
        id: rowA2.id,
        updated_at: rowA2.updated_at,
        chest_cm: rowA2.chest_cm,
        waist_cm: rowA2.waist_cm,
        hips_cm: rowA2.hips_cm,
        shoulder_width_cm: rowA2.shoulder_width_cm,
        neck_cm: null,
        sleeve_length_cm: null,
        inseam_cm: null,
        thigh_cm: null,
        height_cm: null,
        measurement_unit: "cm",
      }),
      categorySlug: "t-shirts",
      fitPreference: "Regular",
    });

    const zaraBefore = before.find((b) => b.brandName === "Zara")?.recommendedSize;
    const zaraAfter = after.find((b) => b.brandName === "Zara")?.recommendedSize;
    assert.notEqual(zaraBefore, zaraAfter);
  });
});
