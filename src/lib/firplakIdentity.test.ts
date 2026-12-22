import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isAllowedFirplakProfile,
  isFirplakEmail,
  isFirplakSession,
  pickFirplakEmail,
  safeCallbackPath,
} from "./firplakIdentity.ts";

const TENANT = "fa1de04f-4780-4d83-a942-93c7ae8dee9d";

describe("dominio Firplak", () => {
  it("acepta firplak.com y firplak.co sin distinguir mayúsculas", () => {
    assert.equal(isFirplakEmail("Ana.Perez@Firplak.com"), true);
    assert.equal(isFirplakEmail("ana@firplak.co"), true);
  });

  it("rechaza otros dominios, subdominios e invitados", () => {
    assert.equal(isFirplakEmail("ana@gmail.com"), false);
    assert.equal(isFirplakEmail("ana@notfirplak.com"), false);
    assert.equal(isFirplakEmail("ana@mail.firplak.com"), false);
    assert.equal(isFirplakEmail("ana_gmail.com#EXT#@firplak.com"), false);
  });
});

describe("perfil de Entra ID", () => {
  it("acepta una cuenta del tenant con UPN de Firplak", () => {
    assert.equal(
      isAllowedFirplakProfile(
        {
          tid: TENANT,
          iss: `https://login.microsoftonline.com/${TENANT}/v2.0`,
          preferred_username: "ana@firplak.com",
        },
        TENANT,
      ),
      true,
    );
  });

  it("acepta firplak.co aunque el claim email venga vacío", () => {
    assert.equal(
      pickFirplakEmail({ preferred_username: "bodega@firplak.co" }),
      "bodega@firplak.co",
    );
  });

  it("rechaza otro tenant aunque el correo parezca de Firplak", () => {
    assert.equal(
      isAllowedFirplakProfile(
        { tid: "00000000-0000-0000-0000-000000000000", email: "ana@firplak.com" },
        TENANT,
      ),
      false,
    );
  });

  it("rechaza un invitado del tenant con correo externo", () => {
    assert.equal(
      isAllowedFirplakProfile(
        {
          tid: TENANT,
          email: "externo@gmail.com",
          preferred_username: "externo_gmail.com#EXT#@firplak.com",
        },
        TENANT,
      ),
      false,
    );
  });

  it("rechaza un emisor que no es el del tenant", () => {
    assert.equal(
      isAllowedFirplakProfile(
        {
          tid: TENANT,
          iss: "https://login.microsoftonline.com/common/v2.0",
          email: "ana@firplak.com",
        },
        TENANT,
      ),
      false,
    );
  });
});

describe("sesión", () => {
  it("exige tid y correo de Firplak", () => {
    assert.equal(
      isFirplakSession({ user: { email: "ana@firplak.com", tid: TENANT } }, TENANT),
      true,
    );
    assert.equal(
      isFirplakSession({ user: { email: "ana@gmail.com", tid: TENANT } }, TENANT),
      false,
    );
    assert.equal(isFirplakSession({ user: { email: "ana@firplak.com" } }, TENANT), false);
  });
});

describe("callback", () => {
  it("solo permite rutas internas", () => {
    assert.equal(safeCallbackPath("/?modulo=ventas"), "/?modulo=ventas");
    assert.equal(safeCallbackPath("https://evil.example"), "/");
    assert.equal(safeCallbackPath("//evil.example"), "/");
    assert.equal(safeCallbackPath("/login"), "/");
  });
});
