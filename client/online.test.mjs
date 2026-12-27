import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:39201";
let browser;
const reg = async (p, u) => {
  await p.goto(base + "/#setup/" + process.env.CHESS_SETUP_TOKEN);
  await p.locator("#account-username").fill(u);
  await p.locator("#account-password").fill(randomUUID());
  await p.locator("form button[type=submit]").click();
};
const ready = async p => {
  await p.getByRole("button", { name: "Ready" }).click();
};
const move = async (p, from, to) => {
  await p.locator(`button[aria-label^="${from}"]`).click();
  await p.locator(`button[aria-label^="${to}"]`).click();
};
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const owner = await browser.newPage(), guest = await browser.newPage();
  const u1 = "owner_" + randomUUID().slice(0, 8), u2 = "guest_" + randomUUID().slice(0, 8);
  await reg(owner, u1);
  await owner.getByRole("button", { name: "Create game" }).click();
  const join = await owner.locator("#private-link").inputValue();
  assert.ok(join.startsWith("http") && join.includes("#join/"), "join URL not found");
  await guest.goto(join);
  await guest.locator("#account-username").fill(u2);
  await guest.locator("#account-password").fill(randomUUID());
  await guest.locator("form button[type=submit]").click();
  await ready(owner);
  await ready(guest);
  const whiteOwner = await owner.locator(".match-player:first-child").filter({ hasText: "(you)" }).count();
  const [white, black] = whiteOwner ? [owner, guest] : [guest, owner];
  const pieceInfo = async (page) => page.locator('.square').evaluateAll((els) =>
    els.map((el) => {
      const m = (el.getAttribute('aria-label') || '').match(/^([a-h])([1-8])(?:\s+(White|Black)\s+(.+))?$/);
      const span = el.querySelector('span');
      return m ? { file: m[1], rank: Number(m[2]), side: m[3] || null, piece: m[4] || null, color: span ? getComputedStyle(span).color : null } : null;
    }).filter(Boolean)
  );
  const whiteSquares = await pieceInfo(white);
  const blackSquares = await pieceInfo(black);
  for (const [squares, first] of [[whiteSquares, { file: 'a', rank: 8 }], [blackSquares, { file: 'h', rank: 1 }]]) {
    assert.equal(squares[0].file, first.file);
    assert.equal(squares[0].rank, first.rank);
    assert.equal(squares.length, 64);
    for (const sq of squares.filter((s) => s.side)) {
      assert.ok((sq.side === 'White' && [1, 2].includes(sq.rank)) || (sq.side === 'Black' && [7, 8].includes(sq.rank)), sq.label ?? JSON.stringify(sq));
    }
  }
  const bySide = (squares) => {
    const out = {};
    for (const sq of squares.filter((s) => s.side)) (out[sq.side] ||= new Set()).add(sq.color);
    return out;
  };
  const whiteColors = bySide(whiteSquares);
  const blackColors = bySide(blackSquares);
  for (const colors of [whiteColors, blackColors]) {
    assert.equal(Object.keys(colors).length, 2);
    assert.equal([...colors.White].length, 1);
    assert.equal([...colors.Black].length, 1);
    assert.notEqual([...colors.White][0], [...colors.Black][0]);
  }
  assert.deepEqual(whiteColors, blackColors);
  for (const squares of [whiteSquares, blackSquares]) {
    assert.equal(squares.filter((s) => s.side === 'White').length, 16);
    assert.equal(squares.filter((s) => s.side === 'Black').length, 16);
  }
  await move(white, "e2", "e4");
  await white.locator(".match-moves li").first().waitFor();
  await white.getByRole("button", { name: "Offer draw" }).click();
  await black.getByRole("button", { name: "Accept draw" }).waitFor();
  await move(black, "e7", "e5");
  await white.getByText("e5", { exact: true }).waitFor();
  await black.getByRole("button", { name: "Accept draw" }).waitFor({ state: "hidden" });
  await black.reload();
  await Promise.all([owner, guest].map(async p => {
    await p.getByText("e5", { exact: true }).waitFor();
  }));
  white.once("dialog", d => d.accept());
  await white.getByRole("button", { name: "Resign" }).click();
  await Promise.all([owner, guest].map(async p => await p.getByText("Game over").waitFor()));
} finally {
  await browser?.close();
}
