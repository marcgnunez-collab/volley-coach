// src/domain/model.ts
function e(e) {
	return typeof e == "object" && e && !Array.isArray(e) ? e : null;
}
function t(e) {
	return Array.isArray(e) ? e : [];
}
function n(e) {
	return e === "ours" || e === "opponent";
}
function r(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 6;
}
function i(t) {
	let n = e(t);
	return n && typeof n.us == "number" && Number.isInteger(n.us) && n.us >= 0 && typeof n.opponent == "number" && Number.isInteger(n.opponent) && n.opponent >= 0 ? Object.freeze({
		us: n.us,
		opponent: n.opponent
	}) : null;
}
// src/domain/scoring.ts
function a(t) {
	let r = e(t), a = i(r?.scoreBefore), o = i(r?.scoreAfter), s = n(r?.winner) ? r.winner : null;
	if (!a || !o || !s) return Object.freeze({
		state: "unknown",
		before: a,
		after: o,
		winner: s
	});
	let c = s === "ours" ? o.us === a.us + 1 && o.opponent === a.opponent : o.opponent === a.opponent + 1 && o.us === a.us;
	return Object.freeze({
		state: c ? "verified" : "inconsistent",
		before: a,
		after: o,
		winner: s
	});
}
function o(n) {
	let r = t(e(n)?.sets), i = 0, o = 0, s = 0, c = 0;
	for (let n of r) for (let r of t(e(n)?.rallies)) {
		if (!e(r)) continue;
		c++;
		let t = a(r).state;
		t === "verified" ? i++ : t === "inconsistent" ? o++ : s++;
	}
	return Object.freeze({
		verified: i,
		inconsistent: o,
		unknown: s,
		rallies: c
	});
}
// src/domain/rotation.ts
function s(e, t = 1) {
	return r(e) ? (e - 1 + (t === 1 ? -1 : 1) + 6) % 6 + 1 : null;
}
function c(e, t) {
	let a = i(e.score), o = n(e.serving) ? e.serving : null, c = r(e.rotationUs) ? e.rotationUs : null, l = r(e.rotationOpponent) ? e.rotationOpponent : null;
	if (!a || !o || !c || !l || !n(t)) return Object.freeze({
		state: "unknown",
		score: a,
		serving: o,
		rotationUs: c,
		rotationOpponent: l,
		sideOut: null
	});
	let u = t !== o;
	return Object.freeze({
		state: "projected",
		score: Object.freeze({
			us: a.us + +(t === "ours"),
			opponent: a.opponent + +(t === "opponent")
		}),
		serving: t,
		rotationUs: u && t === "ours" ? s(c) : c,
		rotationOpponent: u && t === "opponent" ? s(l) : l,
		sideOut: u
	});
}
// src/domain/statistics.ts
function l(n) {
	let r = t(n).map(e).filter((e) => !!e && e.skill === "A"), i = r.filter((e) => e.evaluation === "#").length, a = r.filter((e) => e.evaluation === "=").length, o = r.filter((e) => e.evaluation === "/").length;
	return Object.freeze({
		attempts: r.length,
		kills: i,
		errors: a,
		blocked: o,
		efficiencyPct: r.length ? Math.round((i - a - o) / r.length * 100) : null
	});
}
function u(r, i = "ours") {
	let a = 0, o = 0, s = 0, c = 0, l = 0, u = 0;
	for (let d of t(r)) {
		let t = e(d);
		if (!t) continue;
		let r = t.servingBefore, f = t.winner;
		if (!n(r)) continue;
		let p = r !== i;
		n(f) ? p ? (a++, f === i && o++) : (s++, f === i && c++) : p ? l++ : u++;
	}
	let d = (e, t, n) => Object.freeze({
		attempts: e,
		won: t,
		percent: e ? Math.round(t / e * 100) : null,
		unknown: n
	});
	return Object.freeze({
		sideOut: d(a, o, l),
		breakPoint: d(s, c, u)
	});
}
// src/domain/code-grammar.ts
var d = /^(R?)(\d+)([SREABDFC])([#+!\-/=]?)(.*)$/, f = /^\.([1-9][A-D]?)(?:>([1-9][A-D]?|C[1-8]))?/, p = /* @__PURE__ */ new Set([
	"Z4",
	"Z2",
	"Z1",
	"Z6",
	"1T",
	"31",
	"BACK",
	"PIPE",
	"2T",
	"OTR"
]), m = /* @__PURE__ */ new Set([
	"JF",
	"JP",
	"F",
	"U"
]), h = /* @__PURE__ */ new Set([
	"Q",
	"U",
	"T",
	"M",
	"H",
	"O"
]), g = () => ({
	serveType: null,
	combination: null,
	dvCall: null,
	phase: null,
	blockers: null,
	blockTarget: null,
	direction: null,
	tempo: null,
	subtype: null,
	setType: null,
	special: null,
	custom: null
});
function _(e, t) {
	let n = g(), r = e, i = !0, a = (e, t) => {
		n[e] === null ? n[e] = t : i = !1;
	};
	for (; i && r;) {
		let e = 0;
		if (r.startsWith("::")) {
			let t = r.match(/^::([A-Z0-9]{1,6})(?![A-Z0-9])/);
			t && (a("dvCall", t[1]), e = t[0].length);
		} else if (r.startsWith(":")) {
			let n = r.match(/^:([A-Z0-9]{1,6})(?![A-Z0-9])/);
			n && (p.has(n[1]) ? a("combination", n[1]) : t === "A" || t === "E" ? a("dvCall", n[1]) : i = !1, e = n[0].length);
		} else if (r.startsWith("~")) {
			let n = r.match(/^~([A-Z0-9]{1,6})(?![A-Z0-9])/);
			if (n) {
				let r = n[1];
				(t === "A" || t === "E") && h.has(r) ? a("tempo", r) : m.has(r) ? a("serveType", r) : i = !1, e = n[0].length;
			}
		} else if (r.startsWith("^")) {
			let t = r.match(/^\^(K1|K2|FB|TR)(?![A-Z0-9])/);
			t && (a("phase", t[1]), e = t[0].length);
		} else if (r.startsWith("@")) {
			let t = r.match(/^@([0-3])(?![A-Z0-9])/);
			t && (a("blockers", t[1]), e = t[0].length);
		} else if (r.startsWith("&")) {
			let n = r.match(/^&(\d{1,3})(?![A-Z0-9])/);
			n && t === "B" && (a("blockTarget", n[1]), e = n[0].length);
		} else if (r.startsWith("*")) {
			let n = r.match(/^\*(LIN|DC|DL)(?![A-Z0-9])/);
			n && t === "A" && (a("direction", n[1]), e = n[0].length);
		} else if (r.startsWith("%")) {
			let t = r.match(/^%([A-Z0-9]{1,8})(?![A-Z0-9])/);
			t && (a("subtype", t[1]), e = t[0].length);
		} else if (r.startsWith("|")) {
			let t = r.match(/^\|([FCBPS])(?![A-Z0-9])/);
			t && (a("setType", t[1]), e = t[0].length);
		} else if (r.startsWith("?")) {
			let t = r.match(/^\?([A-Z0-9]{1,10})(?![A-Z0-9])/);
			t && (a("special", t[1]), e = t[0].length);
		} else if (r.startsWith("$")) {
			let t = r.match(/^\$([A-Z0-9]{1,5})(?![A-Z0-9])/);
			t && (a("custom", t[1]), e = t[0].length);
		}
		if (!e) {
			i = !1;
			break;
		}
		r = r.slice(e);
	}
	return Object.freeze({
		ok: i && r.length === 0,
		values: Object.freeze({ ...n })
	});
}
function v(e) {
	let t = String(e ?? "").trim().toUpperCase().replace(/\s+/g, ""), n = () => Object.freeze({
		state: "empty",
		normalized: t,
		team: null,
		dorsal: null,
		skill: null,
		evaluation: null,
		startZone: null,
		endZone: null,
		advanced: "",
		modifiers: Object.freeze(g()),
		reason: "Sin código."
	});
	if (!t) return n();
	let r = t.match(d);
	if (!r || t.length > 160) return Object.freeze({
		state: "unsupported",
		normalized: t,
		team: null,
		dorsal: null,
		skill: null,
		evaluation: null,
		startZone: null,
		endZone: null,
		advanced: "",
		modifiers: Object.freeze(g()),
		reason: "No coincide con la estructura de un código nativo."
	});
	let i = r[1] ? "opponent" : "ours", a = r[2], o = r[3], s = r[4] || "!", c = r[5], l = null, u = null, p = c.match(f);
	p && (l = p[1], u = p[2] || null, c = c.slice(p[0].length), u || o !== "R" && o !== "D" || (u = l, l = null));
	let m = !!p && !p[2] && ![
		"R",
		"D",
		"B"
	].includes(o), h = !!u && u.startsWith("C") && o !== "A", v = _(c, o), y = !m && !h && v.ok && !c.startsWith(".");
	return Object.freeze({
		state: y ? "candidate" : "unsupported",
		normalized: t,
		team: i,
		dorsal: a,
		skill: o,
		evaluation: s,
		startZone: l,
		endZone: u,
		advanced: c,
		modifiers: v.values,
		reason: y ? "Estructura reconocida; la plantilla y las reglas siguen pendientes del parser original." : m ? "El fundamento requiere origen y destino; solo R, D y B admiten una zona única." : h ? "El destino en cono solo corresponde a un ataque." : "El sufijo no está cubierto de forma segura por la gramática TypeScript."
	});
}
function y(e, t) {
	let n = v(e), r = typeof t == "object" && t ? t : null;
	if (n.state !== "candidate" || !r) return Object.freeze({
		state: "unknown",
		reason: "Comparación no disponible."
	});
	let i = r.action && typeof r.action == "object" ? r.action : null;
	if (!i) return Object.freeze({
		state: "unknown",
		reason: "El motor original rechazó el código o no devolvió una acción."
	});
	let a = (e) => String(e ?? "").trim().replace(/^0+(?=\d)/, ""), o = i.team === n.team && i.skill === n.skill && i.evaluation === n.evaluation && a(i.playerNumberSnapshot) === a(n.dorsal);
	return Object.freeze({
		state: o ? "agree" : "disagree",
		reason: o ? "Coinciden los campos básicos con el motor original." : "Diferencia en equipo, dorsal, fundamento o valoración."
	});
}
// src/domain/substitutions.ts
var b = /* @__PURE__ */ new Set([
	"p1",
	"p2",
	"p3",
	"p4",
	"p5",
	"p6"
]);
function x(e) {
	return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : typeof e == "string" && /^\d+$/.test(e) && Number(e) > 0 ? Number(e) : null;
}
function S(t) {
	let n = [], r = String(t.position ?? ""), i = x(t.outgoingPlayer), a = x(t.incomingPlayer), o = e(t.lineup);
	if (t.matchStatus === "finished" && n.push("Partido finalizado."), b.has(r) || n.push("Posición de pista no reconocida."), r === t.liberoActivePosition && n.push("El líbero ocupa esa posición."), i !== null && a !== null && i === a && n.push("El jugador entrante coincide con el saliente."), a !== null && o) {
		for (let [e, t] of Object.entries(o)) if (e !== r && b.has(e) && x(t) === a) {
			n.push("El jugador entrante ya ocupa otra posición.");
			break;
		}
	}
	let s = b.has(r) && o ? x(o[r]) : null;
	i !== null && s !== null && s !== i && n.push("El dorsal saliente no coincide con la posición actual.");
	let c = n.length ? "blocked" : i === null || a === null || !o || s === null ? "unknown" : "plausible";
	return Object.freeze({
		state: c,
		reasons: Object.freeze(n),
		officialLegality: "not-evaluated"
	});
}
// src/state/match-state-contract.ts
function C(e) {
	return [
		e.MatchState,
		e.VC_MATCH_STATE,
		e.VC_SCOUT_VIDEO_BRIDGE,
		e.VC_SCOUT_REPORT_BRIDGE
	];
}
function w(t) {
	for (let n of C(t)) try {
		let t = e(n?.getActive?.());
		if (t && n) return {
			match: t,
			reader: n
		};
	} catch {}
	return null;
}
function T(e) {
	return w(e)?.match || null;
}
function E(n, r) {
	let i = e(r);
	if (!i) return null;
	let a = t(i.sets);
	for (let t of C(n)) try {
		let n = e(t?.getSet?.(i));
		if (n && a.includes(n)) return n;
	} catch {}
	return e(a.find((t) => e(t) && Number(e(t)?.number) === Number(i.currentSet)));
}
function D(t) {
	let n = e(T(t)?.liveRally);
	return Array.isArray(n?.actions) ? n.actions : [];
}
// src/domain/runtime.ts
function O(n) {
	let i = e(n), a = o(n), s = [], c = [];
	for (let n of t(i?.sets)) for (let r of t(e(n)?.rallies)) {
		let n = e(r);
		if (n) {
			s.push(n);
			for (let r of t(n.actions)) {
				let t = e(r);
				t?.skill === "A" && t.team === "ours" && c.push(t);
			}
		}
	}
	let d = r(i?.rotationNo) && r(i?.opponentRotationNo) ? `R${i.rotationNo} · Rival R${i.opponentRotationNo}` : "Sin datos suficientes", f = u(s);
	return Object.freeze({
		matchAvailable: !!i,
		score: a,
		rotation: d,
		sideOutPct: f.sideOut.percent,
		breakPointPct: f.breakPoint.percent,
		attackEfficiencyPct: l(c).efficiencyPct
	});
}
function k(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_DOMAIN_2055) return e.VC_DOMAIN_2055;
	let r = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, i = r("section", "vc2055-domain");
	i.id = "vc2055-domain";
	let a = r("div", "vc2055-heading"), o = r("div");
	o.append(r("small", "", "MOTOR DE DOMINIO · V20.5.5"), r("h3", "", "Reglas TypeScript · diagnóstico")), a.append(o, r("span", "", "Solo lectura"));
	let c = r("p", "", "Puntuación, rotaciones, códigos y estadísticas tipadas. El registro, marcador y nube siguen utilizando el motor original."), l = r("p", "vc2055-status", "Sin datos comprobados");
	l.setAttribute("role", "status");
	let u = r("div", "vc2055-metrics"), d = [
		["verified", "Trazas verificadas"],
		["inconsistent", "Inconsistencias"],
		["unknown", "Trazas sin datos"],
		["rotation", "Rotaciones"],
		["so", "Side-Out propio"],
		["bp", "Break Point propio"],
		["attack", "Eficiencia ataque"]
	], f = /* @__PURE__ */ new Map();
	for (let [e, t] of d) {
		let n = r("div");
		n.append(r("small", "", t));
		let i = r("strong", "", "—");
		n.append(i), u.append(n), f.set(e, i);
	}
	let p = r("button", "vc2055-refresh", "Comprobar reglas");
	p.setAttribute("type", "button");
	let m = r("p", "vc2055-note", "Una traza sin datos no es un error. Las comprobaciones no sustituyen la validación oficial de líberos y sustituciones ni confirman la sincronización en otro dispositivo.");
	i.append(a, c, l, u, p, m);
	let h = t.getElementById("vc2053-modular-core");
	h?.parentNode === n ? h.insertAdjacentElement("afterend", i) : n.insertAdjacentElement("afterbegin", i);
	let g = () => O(T(e)), _ = (e) => e === null ? "—" : `${e}%`, y = () => {
		let e = g();
		l.textContent = e.matchAvailable ? "Datos del partido original examinados" : "Sin partido activo", i.dataset.state = e.matchAvailable ? "available" : "waiting";
		let t = {
			verified: String(e.score.verified),
			inconsistent: String(e.score.inconsistent),
			unknown: String(e.score.unknown),
			rotation: e.rotation,
			so: _(e.sideOutPct),
			bp: _(e.breakPointPct),
			attack: _(e.attackEfficiencyPct)
		};
		for (let [e, n] of Object.entries(t)) {
			let t = f.get(e);
			t && t.textContent !== n && (t.textContent = n);
		}
	}, b = !1, x = !1, C = () => {
		x || b || !n.classList.contains("active") || (b = !0, Promise.resolve().then(() => {
			b = !1, x || y();
		}));
	};
	p.addEventListener("click", y);
	let w = () => {}, E = !1;
	if (e.VC_STATE_2059) {
		let t = [
			e.VC_STATE_2059.subscribe("score", C),
			e.VC_STATE_2059.subscribe("court", C),
			e.VC_STATE_2059.subscribe("rally", C),
			e.VC_STATE_2059.subscribe("status", C)
		];
		w = () => t.forEach((e) => e());
	} else {
		E = !0, t.addEventListener("vc:matchstatechange", C);
		try {
			let t = e.MatchState?.subscribe?.(C);
			typeof t == "function" && (w = t);
		} catch {}
	}
	let D = typeof MutationObserver == "function" ? new MutationObserver(C) : null;
	D?.observe(n, {
		attributes: !0,
		attributeFilter: ["class"]
	}), n.classList.contains("active") && y();
	let k = Object.freeze({
		version: "20.5.5",
		readOnly: !0,
		inspectCodeShape: v,
		inspectSubstitution: S,
		nextRotation: s,
		inspectCurrent: g,
		dispose() {
			x || (x = !0, D?.disconnect(), w(), E && t.removeEventListener("vc:matchstatechange", C), i.remove(), e.VC_DOMAIN_2055 === k && delete e.VC_DOMAIN_2055);
		}
	});
	return e.VC_DOMAIN_2055 = k, k;
}
// src/domain/shadow-validation.ts
var A = 80, j = (e) => e === "v800-code" ? "directo" : e === "v113-video-code" ? "video" : "otro", M = (e) => v(e);
function N(t) {
	let n = e(t), r = M(n?.code), i = j(n?.source), a = e(n?.nativeShape), o = {
		source: i,
		skill: r.skill || "—",
		advanced: !!r.advanced
	};
	if (a) {
		if (r.state !== "candidate") return Object.freeze({
			kind: "coverage-gap",
			...o,
			reason: "El motor original reconoce una sintaxis aún no cubierta por el módulo TS."
		});
		let e = y(n?.code, { action: a });
		if (e.state === "agree") return Object.freeze({
			kind: "agree",
			...o,
			reason: "Coinciden equipo, dorsal, fundamento y valoración."
		});
		if (e.state === "disagree") return Object.freeze({
			kind: "difference",
			...o,
			reason: "Difieren campos básicos frente al parser nativo."
		});
	}
	return n?.state === "error" ? Object.freeze({
		kind: "native-reject",
		...o,
		reason: "El motor original no aceptó el borrador; puede faltar un jugador o un campo."
	}) : Object.freeze({
		kind: "unverified",
		...o,
		reason: "No hay dos resultados completos para comparar."
	});
}
function P() {
	let e = 0, t = 0, n = 0, r = 0, i = 0, a = 0, o = [];
	return Object.freeze({
		record(s) {
			let c = N(s);
			return e++, c.kind === "agree" ? t++ : c.kind === "difference" ? n++ : c.kind === "coverage-gap" ? r++ : c.kind === "native-reject" ? i++ : a++, c.kind !== "agree" && (o.push(c), o.length > A && o.shift()), c;
		},
		snapshot: () => Object.freeze({
			version: "20.5.6",
			mode: "in-memory-read-only",
			counters: Object.freeze({
				total: e,
				agree: t,
				difference: n,
				coverageGap: r,
				nativeReject: i,
				unverified: a
			}),
			recent: Object.freeze([...o]),
			limitations: Object.freeze([
				"Solo compara borradores vistos por la previsualización nativa; no acredita que se hayan registrado.",
				"Una diferencia de sintaxis no prueba un error de puntuación.",
				"No incluye códigos, dorsales, nombres, identificadores de partido ni datos de nube."
			])
		}),
		clear() {
			e = 0, t = 0, n = 0, r = 0, i = 0, a = 0, o.length = 0;
		}
	});
}
// src/domain/shadow-runtime.ts
function F(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_SHADOW_2056) return e.VC_SHADOW_2056;
	let r = P(), i = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, a = i("section", "vc2056-shadow");
	a.id = "vc2056-shadow";
	let o = i("div", "vc2056-heading"), s = i("div");
	s.append(i("small", "", "VALIDACIÓN PARALELA · V20.5.6"), i("h3", "", "Comparación de códigos · sesión actual")), o.append(s, i("span", "", "Sin modificar scouting")), a.append(o, i("p", "", "Compara los borradores ya revisados por el motor nativo con el módulo TypeScript, sin volver a ejecutar el parser."));
	let c = i("div", "vc2056-stats"), l = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["total", "Borradores vistos"],
		["agree", "Coincidencias"],
		["coverageGap", "Cobertura pendiente"],
		["difference", "Diferencias"],
		["nativeReject", "Rechazos nativos"],
		["unverified", "Sin comparar"]
	]) {
		let n = i("div");
		n.append(i("small", "", t));
		let r = i("strong", "", "0");
		l.set(e, r), n.append(r), c.append(n);
	}
	a.append(c);
	let u = i("div", "vc2056-actions"), d = i("button", "", "Actualizar informe");
	d.setAttribute("type", "button");
	let f = i("button", "", "Descargar informe JSON");
	f.setAttribute("type", "button");
	let p = i("button", "", "Limpiar sesión");
	p.setAttribute("type", "button"), u.append(d, f, p), a.append(u);
	let m = i("h4", "", "Últimas incidencias de análisis"), h = i("div", "vc2056-recent");
	a.append(m, h), a.append(i("p", "vc2056-note", "Solo se recopilan diferencias de previsualización; no se almacenan códigos, dorsales, nombres ni datos en la nube. Una cobertura pendiente no significa un código erróneo."));
	let g = t.getElementById("vc2055-domain");
	g?.parentNode === n ? g.insertAdjacentElement("afterend", a) : n.insertAdjacentElement("afterbegin", a);
	let _ = () => {
		let e = r.snapshot(), t = e.counters, n = {
			total: t.total,
			agree: t.agree,
			coverageGap: t.coverageGap,
			difference: t.difference,
			nativeReject: t.nativeReject,
			unverified: t.unverified
		};
		for (let [e, t] of Object.entries(n)) {
			let n = l.get(e);
			n && n.textContent !== String(t) && (n.textContent = String(t));
		}
		a.dataset.state = t.difference ? "review" : "normal", h.replaceChildren();
		let o = e.recent.slice(-5).reverse();
		if (!o.length) h.append(i("p", "", "Todavía no hay incidencias de previsualización."));
		else for (let e of o) {
			let t = i("div", "vc2056-finding");
			t.append(i("strong", "", e.kind), i("span", "", `${e.source} · ${e.skill} · ${e.reason}`)), h.append(t);
		}
	}, v = !1, y = !1, b = () => {
		y || v || !n.classList.contains("active") || (v = !0, Promise.resolve().then(() => {
			v = !1, y || _();
		}));
	}, x = (e) => {
		y || (r.record(e.detail), b());
	};
	t.addEventListener("vc:scout-code-preflight", x), d.addEventListener("click", _), p.addEventListener("click", () => {
		r.clear(), _();
	}), f.addEventListener("click", () => {
		let n = r.snapshot(), i = new Blob([JSON.stringify(n, null, 2)], { type: "application/json" }), a = URL.createObjectURL(i), o = t.createElement("a");
		o.href = a, o.download = "volley-coach-v2056-comparacion-codigos.json", t.body.appendChild(o), o.click(), o.remove(), e.setTimeout(() => URL.revokeObjectURL(a), 1e3);
	});
	let S = typeof MutationObserver == "function" ? new MutationObserver(b) : null;
	S?.observe(n, {
		attributes: !0,
		attributeFilter: ["class"]
	}), n.classList.contains("active") && _();
	let C = Object.freeze({
		version: "20.5.6",
		readOnly: !0,
		getReport: () => r.snapshot(),
		clearReport: () => {
			r.clear(), _();
		},
		dispose: () => {
			y || (y = !0, S?.disconnect(), t.removeEventListener("vc:scout-code-preflight", x), a.remove(), e.VC_SHADOW_2056 === C && delete e.VC_SHADOW_2056);
		}
	});
	return e.VC_SHADOW_2056 = C, C;
}
// src/domain/rally-boundaries.ts
var I = () => Object.freeze({
	state: "unknown",
	target: null,
	setFinished: null,
	matchFinished: null,
	setWinner: null
});
function L(r, a) {
	let o = e(r), s = i(a);
	if (!o || !s) return I();
	let c = Number(o.currentSet);
	if (!Number.isInteger(c) || c < 1 || c > 5) return I();
	let l = t(o.sets).map(e).find((e) => e && Number(e.number) === c);
	if (!l) return I();
	let u = c === 5 ? 15 : 25;
	if (!((s.us >= u || s.opponent >= u) && Math.abs(s.us - s.opponent) >= 2)) return Object.freeze({
		state: "projected",
		target: u,
		setFinished: !1,
		matchFinished: !1,
		setWinner: null
	});
	let d = s.us > s.opponent ? "ours" : "opponent", f = 0;
	for (let r of t(o.sets)) {
		let t = e(r);
		if (t && t !== l && t.finished === !0) {
			if (!n(t.winner)) return I();
			t.winner === d && f++;
		}
	}
	return Object.freeze({
		state: "projected",
		target: u,
		setFinished: !0,
		matchFinished: f + 1 >= 3,
		setWinner: d
	});
}
function R(t) {
	let n = e(t), r = e(n?.lineupBefore), i = !!e(r?.ours) && !!e(r?.opponent), a = (t) => !!e(t), o = [
		"liveVideoSessionId",
		"liveVideoStart",
		"liveVideoEnd",
		"liveVideoLinkedAt"
	], s = o.filter((e) => n?.[e] !== null && n?.[e] !== void 0).length;
	return Object.freeze({
		lineup: i ? "captured" : "missing",
		baseLineup: a(n?.baseLineupBefore) ? "captured" : i ? "native-fallback" : "missing",
		libero: a(n?.liberoBefore) ? "captured" : "native-fallback",
		roles: a(n?.lineupRolesBefore) ? "captured" : i ? "native-fallback" : "missing",
		actionsCaptured: Array.isArray(n?.actions),
		video: s === o.length ? "linked" : s ? "partial" : "not-linked",
		readOnly: !0
	});
}
// src/domain/rally-transition.ts
var ee = (e, t, a, o) => {
	let s = i(e);
	return s && n(t) && r(a) && r(o) ? Object.freeze({
		score: s,
		serving: t,
		rotationUs: a,
		rotationOpponent: o
	}) : null;
}, z = (e, t, n = null, r = null, i = null, a = null) => Object.freeze({
	kind: e,
	state: t === "ready" ? "projected" : t === "finished" ? "blocked" : "unknown",
	reason: t,
	before: n,
	after: r,
	setBoundary: i,
	restoration: a,
	includesLineups: !1,
	readOnly: !0
}), te = (n) => t(n.sets).map(e).find((e) => e && Number(e.number) === Number(n.currentSet) && Number.isInteger(Number(n.currentSet))) || null, ne = (e, t) => e.us === t.us && e.opponent === t.opponent;
function re(t, r) {
	let a = e(t);
	if (!a) return z("award-point", "no-match");
	if (a.status === "finished") return z("award-point", "finished");
	let o = te(a);
	if (!o) return z("award-point", "no-set");
	if (o.finished === !0) return z("award-point", "finished");
	let s = i({
		us: o.scoreUs,
		opponent: o.scoreOpponent
	}), l = e(e(a.liveRally)?.startSnapshot), u = ee(s, l ? l.servingBefore : a.servingTeam, l ? l.rotationBefore : a.rotationNo, l ? l.opponentRotationBefore : a.opponentRotationNo);
	if (!u || !n(r)) return z("award-point", "invalid-data");
	if (l) {
		let e = i(l.scoreBefore);
		if (!e || !ne(e, u.score) || l.servingBefore !== a.servingTeam || l.rotationBefore !== a.rotationNo || l.opponentRotationBefore !== a.opponentRotationNo) return z("award-point", "stale-score", u);
	}
	let d = c({
		score: u.score,
		serving: u.serving,
		rotationUs: u.rotationUs,
		rotationOpponent: u.rotationOpponent
	}, r), f = ee(d.score, d.serving, d.rotationUs, d.rotationOpponent);
	return f ? z("award-point", "ready", u, f, L(a, f.score)) : z("award-point", "invalid-data", u);
}
function B(n) {
	let r = e(n);
	if (!r) return z("undo-last-rally", "no-match");
	if (r.status === "finished") return z("undo-last-rally", "finished");
	let o = te(r);
	if (!o) return z("undo-last-rally", "no-set");
	let s = t(o.rallies), c = e(s[s.length - 1]);
	if (!c) return z("undo-last-rally", "no-rallies");
	let l = ee(i({
		us: o.scoreUs,
		opponent: o.scoreOpponent
	}), r.servingTeam, r.rotationNo, r.opponentRotationNo), u = ee(c.scoreBefore, c.servingBefore, c.rotationBefore, c.opponentRotationBefore);
	if (!l || !u || a(c).state !== "verified") return z("undo-last-rally", "invalid-data", l);
	let d = i(c.scoreAfter);
	return !d || !ne(d, l.score) ? z("undo-last-rally", "stale-score", l) : z("undo-last-rally", "ready", l, u, null, R(c));
}
function V(t, o = null) {
	let s = e(t), l = e(o), u = a(s), d = "unknown", f = "unknown", p = i(l?.scoreBefore);
	u.after && p && (d = ne(u.after, p) ? "match" : "mismatch");
	let m = ee(s?.scoreBefore, s?.servingBefore, s?.rotationBefore, s?.opponentRotationBefore);
	if (m && l) {
		let e = c({
			score: m.score,
			serving: m.serving,
			rotationUs: m.rotationUs,
			rotationOpponent: m.rotationOpponent
		}, s?.winner);
		e.state === "projected" && n(l.servingBefore) && r(l.rotationBefore) && r(l.opponentRotationBefore) && (f = e.serving === l.servingBefore && e.rotationUs === l.rotationBefore && e.rotationOpponent === l.opponentRotationBefore ? "match" : "mismatch");
	}
	return Object.freeze({
		score: u,
		scoreLink: d,
		rotationLink: f,
		undoTo: m
	});
}
// src/domain/committed-audit.ts
var H = 2e4, ie = 6e4, ae = 80, oe = /* @__PURE__ */ new Set([
	"S",
	"R",
	"E",
	"A",
	"B",
	"D",
	"F",
	"C"
]), se = (e) => typeof e == "string" && oe.has(e) ? e : "—", ce = {
	difference: "El código guardado y los campos de la acción no coinciden.",
	"coverage-gap": "El código guardado utiliza sintaxis todavía no cubierta por TypeScript.",
	unverified: "Faltan campos del registro para comprobarlo con seguridad.",
	"no-code": "La acción está registrada sin código original.",
	score: "El ganador no concuerda con el cambio de marcador registrado.",
	"score-sequence": "El tanteo final y el inicial del siguiente rally no coinciden.",
	rotation: "La siguiente rotación o el turno de saque no concuerdan con la proyección básica."
};
function le(t) {
	let r = e(t), i = se(r?.skill);
	if (!r) return Object.freeze({
		kind: "unverified",
		skill: i
	});
	let a = typeof r.code == "string" ? r.code.trim() : "";
	if (!a) return Object.freeze({
		kind: "no-code",
		skill: i
	});
	let o = v(a);
	if (o.state !== "candidate") return Object.freeze({
		kind: "coverage-gap",
		skill: se(o.skill) || i
	});
	if (!n(r.team) || !oe.has(String(r.skill)) || ![
		"#",
		"+",
		"!",
		"-",
		"/",
		"="
	].includes(String(r.evaluation)) || r.playerNumberSnapshot === null || r.playerNumberSnapshot === void 0 || String(r.playerNumberSnapshot).trim() === "") return Object.freeze({
		kind: "unverified",
		skill: se(o.skill)
	});
	let s = y(a, { action: r });
	return Object.freeze({
		kind: s.state === "agree" ? "agree" : s.state === "disagree" ? "difference" : "unverified",
		skill: se(o.skill)
	});
}
function ue(n) {
	let r = e(n), i = {
		actions: 0,
		agree: 0,
		difference: 0,
		coverageGap: 0,
		unverified: 0,
		noCode: 0,
		rallies: 0,
		scoreVerified: 0,
		scoreInconsistent: 0,
		scoreUnknown: 0,
		scoreLinksChecked: 0,
		scoreLinksMismatch: 0,
		rotationsChecked: 0,
		rotationsMismatch: 0
	}, a = [], o = !1, s = (e, t, n = "—") => {
		a.push(Object.freeze({
			kind: e,
			location: t,
			skill: se(n),
			reason: ce[e]
		})), a.length > ae && a.shift();
	}, c = (e, t) => {
		if (i.actions >= ie) return o = !0, !1;
		i.actions++;
		let n = le(e);
		return n.kind === "agree" ? i.agree++ : n.kind === "difference" ? i.difference++ : n.kind === "coverage-gap" ? i.coverageGap++ : n.kind === "no-code" ? i.noCode++ : i.unverified++, n.kind !== "agree" && s(n.kind, t, n.skill), !0;
	}, l = t(r?.sets);
	main: for (let n = 0; n < l.length; n++) {
		let r = e(l[n]);
		if (!r) continue;
		let a = t(r.rallies);
		for (let r = 0; r < a.length; r++) {
			if (i.rallies >= H) {
				o = !0;
				break main;
			}
			let l = e(a[r]);
			if (!l) continue;
			i.rallies++;
			let u = `S${n + 1} · R${r + 1}`, d = e(a[r + 1]), f = V(l, d);
			f.score.state === "verified" ? i.scoreVerified++ : f.score.state === "inconsistent" ? (i.scoreInconsistent++, s("score", u)) : i.scoreUnknown++;
			for (let [e, n] of t(l.actions).entries()) if (!c(n, `${u} · A${e + 1}`)) break main;
			d && (f.scoreLink !== "unknown" && (i.scoreLinksChecked++, f.scoreLink === "mismatch" && (i.scoreLinksMismatch++, s("score-sequence", `${u} → R${r + 2}`))), f.rotationLink !== "unknown" && (i.rotationsChecked++, f.rotationLink === "mismatch" && (i.rotationsMismatch++, s("rotation", `${u} → R${r + 2}`))));
		}
	}
	if (!o && r) {
		for (let [n, i] of t(e(r.liveRally)?.actions).entries()) if (!c(i, `En curso · A${n + 1}`)) break;
	}
	return Object.freeze({
		version: "20.5.7",
		mode: "canonical-local-read-only",
		matchAvailable: !!r,
		truncated: o,
		counters: Object.freeze({ ...i }),
		recent: Object.freeze([...a]),
		limitations: Object.freeze([
			"Examina el estado local del partido abierto; no demuestra escritura en IndexedDB ni recepción en otro dispositivo.",
			"Los cotejos de rotación son estructurales, no sanciones oficiales ni verificación completa de sustituciones.",
			"La sintaxis todavía no soportada y los datos ausentes se separan de las diferencias demostradas.",
			"No se exportan códigos, dorsales, jugadores, identificadores de partido ni vídeos.",
			"Se comprueban como máximo 20 000 rallies y 60 000 acciones en un informe."
		])
	});
}
// src/domain/committed-runtime.ts
function de(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_COMMITTED_2057) return e.VC_COMMITTED_2057;
	let r = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, i = r("section", "vc2057-committed");
	i.id = "vc2057-committed";
	let a = r("div", "vc2057-heading"), o = r("div");
	o.append(r("small", "", "ACCIONES CONFIRMADAS · V20.5.7"), r("h3", "", "Auditoría del scouting registrado")), a.append(o, r("span", "", "Solo lectura"));
	let s = r("p", "", "Comprueba códigos ya presentes en el partido, puntuación y continuidad de rotaciones. No añade ni corrige jugadas."), c = r("p", "vc2057-status", "Pendiente de comprobar");
	c.setAttribute("role", "status");
	let l = r("div", "vc2057-stats"), u = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["actions", "Acciones examinadas"],
		["agree", "Coincidencias"],
		["difference", "Diferencias"],
		["coverageGap", "Cobertura pendiente"],
		["unverified", "Sin verificar"],
		["noCode", "Sin código"],
		["rallies", "Rallies"],
		["scoreInconsistent", "Marcadores inconsistentes"],
		["scoreLinksMismatch", "Continuidad de tanteo"],
		["rotationsMismatch", "Rotaciones a revisar"]
	]) {
		let n = r("div");
		n.append(r("small", "", t));
		let i = r("strong", "", "—");
		u.set(e, i), n.append(i), l.append(n);
	}
	let d = r("div", "vc2057-actions"), f = r("button", "", "Comprobar partido");
	f.setAttribute("type", "button");
	let p = r("button", "", "Descargar informe JSON");
	p.setAttribute("type", "button"), p.disabled = !0, d.append(f, p);
	let m = r("h4", "", "Incidencias que conviene revisar"), h = r("div", "vc2057-recent");
	i.append(a, s, c, l, d, m, h, r("p", "vc2057-note", "La lectura se realiza únicamente al pulsar «Comprobar partido». No valida la nube ni aplica reglas arbitrales completas. Los códigos y dorsales no aparecen en el informe."));
	let g = t.getElementById("vc2056-shadow") || t.getElementById("vc2055-domain");
	g?.parentNode === n ? g.insertAdjacentElement("afterend", i) : n.insertAdjacentElement("afterbegin", i);
	let _ = null, v = !1, y = !1, b = 0, x = () => T(e), S = () => {
		if (y) return;
		_ ? v ? (c.textContent = "El partido ha cambiado. Repite la comprobación para actualizar el informe.", i.dataset.state = "stale") : _.matchAvailable ? _.truncated ? (c.textContent = "Comprobación parcial: se alcanzó el límite de seguridad.", i.dataset.state = "partial") : (c.textContent = "Acciones del estado local examinadas; no implica confirmación en nube.", i.dataset.state = _.counters.difference || _.counters.scoreInconsistent || _.counters.scoreLinksMismatch || _.counters.rotationsMismatch ? "review" : "available") : (c.textContent = "No hay un partido activo que comprobar.", i.dataset.state = "waiting") : (c.textContent = "Pendiente de comprobar", i.dataset.state = "waiting"), p.disabled = !_ || v || !_.matchAvailable;
		for (let [e, t] of u) {
			let n = _?.counters[e], r = n === void 0 ? "—" : String(n);
			t.textContent !== r && (t.textContent = r);
		}
		h.replaceChildren();
		let e = _?.recent.slice(-8).reverse() || [];
		if (!e.length) h.append(r("p", "", _ ? "Sin incidencias en los registros examinados." : "Ejecuta la comprobación para revisar el partido abierto."));
		else for (let t of e) {
			let e = r("div", "vc2057-finding");
			e.append(r("strong", "", t.location), r("span", "", t.reason)), h.append(e);
		}
	}, C = () => {
		let e = ue(x());
		return _ = e, v = !1, S(), e;
	}, w = () => {
		y || (b++, _ && !v && (v = !0, c.textContent = "El partido ha cambiado. Repite la comprobación para actualizar el informe.", i.dataset.state = "stale", p.disabled = !0));
	};
	f.addEventListener("click", () => {
		if (y) return;
		let t = ++b;
		c.textContent = "Comprobando los registros locales…", f.disabled = !0, e.setTimeout(() => {
			if (y || t !== b) f.disabled = !1, S();
			else try {
				C();
			} catch {
				c.textContent = "No se pudo completar la comprobación; el partido permanece intacto.";
			} finally {
				f.disabled = !1;
			}
		}, 0);
	}), p.addEventListener("click", () => {
		if (y || !_ || v || !_.matchAvailable) return;
		let n = new Blob([JSON.stringify(_, null, 2)], { type: "application/json" }), r = URL.createObjectURL(n), i = t.createElement("a");
		i.href = r, i.download = "volley-coach-v2057-auditoria-acciones.json", t.body.appendChild(i), i.click(), i.remove(), e.setTimeout(() => URL.revokeObjectURL(r), 1e3);
	});
	let E = () => {}, D = !1;
	if (e.VC_STATE_2059) E = e.VC_STATE_2059.subscribe("change", w);
	else {
		D = !0, t.addEventListener("vc:matchstatechange", w);
		try {
			let t = (e.MatchState || e.VC_MATCH_STATE)?.subscribe?.(w);
			typeof t == "function" && (E = t);
		} catch {}
	}
	let O = typeof MutationObserver == "function" ? new MutationObserver(() => {
		n.classList.contains("active") && S();
	}) : null;
	O?.observe(n, {
		attributes: !0,
		attributeFilter: ["class"]
	}), n.classList.contains("active") && S();
	let k = Object.freeze({
		version: "20.5.7",
		readOnly: !0,
		getReport: () => _,
		runAudit: C,
		dispose() {
			y || (y = !0, b++, O?.disconnect(), E(), D && t.removeEventListener("vc:matchstatechange", w), i.remove(), _ = null, e.VC_COMMITTED_2057 === k && delete e.VC_COMMITTED_2057);
		}
	});
	return e.VC_COMMITTED_2057 = k, k;
}
// src/domain/grammar-runtime.ts
function fe(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_CODE_GRAMMAR_2058) return e.VC_CODE_GRAMMAR_2058;
	let r = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, i = r("section", "vc2058-grammar");
	i.id = "vc2058-grammar";
	let a = r("div", "vc2058-heading"), o = r("div");
	o.append(r("small", "", "GRAMÁTICA DE CÓDIGOS · V20.5.8"), r("h3", "", "Referencia de código rápido")), a.append(o, r("span", "", "No registra acciones"));
	let s = r("p", "", "Comprueba la estructura de un código localmente. Es una ayuda sintáctica: no verifica jugadores, rotaciones ni aceptación por el motor original."), c = r("div", "vc2058-entry"), l = r("label", "", "Código de prueba");
	l.setAttribute("for", "vc2058-code");
	let u = r("input");
	u.id = "vc2058-code", u.maxLength = 160, u.placeholder = "12A#.4B>5D*DC~T::31", u.setAttribute("autocomplete", "off"), u.setAttribute("spellcheck", "false");
	let d = r("button", "", "Comprobar estructura");
	d.type = "button", c.append(l, u, d);
	let f = r("p", "vc2058-status", "Escribe un código para consultar la sintaxis.");
	f.setAttribute("role", "status");
	let p = r("div", "vc2058-result"), m = r("p", "vc2058-examples", "Ejemplos: 7R#.6 · 12A#.4B>5D*DC · 3B#.4&12 · 12A#.4B>C5::31~T");
	i.append(a, s, c, f, p, m, r("p", "vc2058-note", "Los códigos introducidos no se guardan en el informe, en el historial ni en la nube. No se incorpora todavía la sintaxis completa DV4 (.dvw)."));
	let h = t.getElementById("vc2057-committed") || t.getElementById("vc2056-shadow");
	h?.parentNode === n ? h.insertAdjacentElement("afterend", i) : n.insertAdjacentElement("afterbegin", i);
	let g = !1, _ = () => {
		if (g) return;
		let e = v(u.value);
		if (i.dataset.state = e.state, f.textContent = e.state === "candidate" ? "Estructura reconocida; aceptación del parser nativo no comprobada." : e.state === "empty" ? "Escribe un código para consultar la sintaxis." : e.reason, p.replaceChildren(), e.state === "empty") return;
		let t = [
			["Equipo", e.team === "ours" ? "Propio" : e.team === "opponent" ? "Rival" : "—"],
			["Fundamento", e.skill],
			["Valoración", e.evaluation],
			["Origen", e.startZone],
			["Destino", e.endZone],
			["Saque", e.modifiers.serveType],
			["Combinación", e.modifiers.combination],
			["Llamada", e.modifiers.dvCall],
			["Fase", e.modifiers.phase],
			["Bloqueadores", e.modifiers.blockers],
			["Objetivo bloqueo", e.modifiers.blockTarget],
			["Dirección", e.modifiers.direction],
			["Tempo", e.modifiers.tempo],
			["Subtipo", e.modifiers.subtype],
			["Tipo colocación", e.modifiers.setType],
			["Especial", e.modifiers.special],
			["Personalizado", e.modifiers.custom]
		];
		for (let [e, n] of t) {
			if (!n || n === "—") continue;
			let t = r("span", "vc2058-token");
			t.append(r("small", "", e), r("b", "", n)), p.append(t);
		}
	};
	d.addEventListener("click", _), u.addEventListener("keydown", (e) => {
		e.key === "Enter" && (e.preventDefault(), _());
	});
	let y = Object.freeze({
		version: "20.5.8",
		readOnly: !0,
		inspect: v,
		dispose() {
			g || (g = !0, i.remove(), e.VC_CODE_GRAMMAR_2058 === y && delete e.VC_CODE_GRAMMAR_2058);
		}
	});
	return e.VC_CODE_GRAMMAR_2058 = y, y;
}
// src/state/match-observable.ts
var pe = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : null, me = (e) => typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null, he = (e, t) => Object.keys(e).every((n) => Object.is(e[n], t[n]));
function ge(i, a) {
	let o = e(i), s = me(o?.currentSet), c = t(o?.sets), l = e(a) || e(c.find((t) => e(t)?.number === s)), u = o?.status === "live" || o?.status === "finished" ? o.status : null;
	return Object.freeze({
		score: Object.freeze({
			set: s,
			us: pe(l?.scoreUs),
			opponent: pe(l?.scoreOpponent)
		}),
		court: Object.freeze({
			serving: n(o?.servingTeam) ? o.servingTeam : null,
			rotationUs: r(o?.rotationNo) ? o.rotationNo : null,
			rotationOpponent: r(o?.opponentRotationNo) ? o.opponentRotationNo : null
		}),
		rally: Object.freeze({
			completed: l ? t(l.rallies).length : null,
			liveActions: e(o?.liveRally) ? t(e(o?.liveRally)?.actions).length : null
		}),
		status: Object.freeze({
			matchAvailable: !!o,
			phase: u
		})
	});
}
function _e(e) {
	let t = [
		"score",
		"court",
		"rally",
		"status"
	], n = [...t, "change"], r = new Map(n.map((e) => [e, /* @__PURE__ */ new Set()])), i = () => {
		let t = w(e);
		return t ? ge(t.match, E(e, t.match)) : ge(null);
	}, a = i(), o = !1, s = !1, c = !1, l = 0, u = 0, d = 0, f = (e = !1) => {
		if (o) return;
		let n = i(), s = t.filter((e) => !he(a[e], n[e]));
		s.length && (a = n, u++), (e || s.length) && s.push("change");
		for (let e of s) for (let t of r.get(e) || []) {
			d++;
			try {
				t(a);
			} catch {}
		}
	}, p = () => {
		o || (l++, c = !0, s || (s = !0, Promise.resolve().then(() => {
			s = !1;
			let e = c;
			c = !1, f(e);
		})));
	}, m = () => (f(), a), h = e.MatchState || e.VC_MATCH_STATE, g = () => {};
	try {
		let e = h?.subscribe?.(p);
		typeof e == "function" && (g = e);
	} catch {}
	return e.document.addEventListener("vc:matchstatechange", p), Object.freeze({
		version: "20.5.9",
		readOnly: !0,
		getSnapshot: () => a,
		subscribe(e, t) {
			if (o || !r.has(e) || typeof t != "function") return () => {};
			let n = r.get(e);
			return n.add(t), () => {
				n.delete(t);
			};
		},
		refresh: m,
		diagnostics: () => Object.freeze({
			readOnly: !0,
			signals: l,
			updates: u,
			notifications: d,
			subscribers: [...r.values()].reduce((e, t) => e + t.size, 0)
		}),
		dispose() {
			if (!o) {
				o = !0, g(), e.document.removeEventListener("vc:matchstatechange", p);
				for (let e of r.values()) e.clear();
			}
		}
	});
}
// src/state/runtime.ts
function ve(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_STATE_2059) return e.VC_STATE_2059;
	let r = _e(e), i = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, a = i("section", "vc2059-observable");
	a.id = "vc2059-observable";
	let o = i("div", "vc2059-heading"), s = i("div");
	s.append(i("small", "", "ESTADO OBSERVABLE · V20.5.9"), i("h3", "", "Lectura unificada del partido")), o.append(s, i("span", "", "Solo lectura"));
	let c = i("p", "", "Marcador, saque y rotaciones proceden del partido original. Las actualizaciones se agrupan y solo se avisa a cada consumidor cuando cambian sus datos."), l = i("p", "vc2059-status", "Esperando partido activo");
	l.setAttribute("role", "status");
	let u = i("div", "vc2059-metrics"), d = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["score", "Marcador del set"],
		["serve", "Saque"],
		["court", "Rotaciones"],
		["rallies", "Rallies del set"],
		["actions", "Acciones del rally"],
		["updates", "Actualizaciones selectivas"]
	]) {
		let n = i("div");
		n.append(i("small", "", t));
		let r = i("strong", "", "—");
		n.append(r), u.append(n), d.set(e, r);
	}
	let f = i("button", "vc2059-refresh", "Actualizar lectura");
	f.type = "button", a.append(o, c, l, u, f, i("p", "vc2059-note", "Esta vista no corrige el tanteo, no controla sustituciones y no confirma la recepción en la nube. No contiene otro motor de partido."));
	let p = t.getElementById("vc2058-grammar") || t.getElementById("vc2057-committed");
	p?.parentNode === n ? p.insertAdjacentElement("afterend", a) : n.append(a);
	let m = !1, h = !1, g = (e, t) => {
		let n = d.get(e);
		n && n.textContent !== t && (n.textContent = t);
	}, _ = () => {
		if (m) return;
		let e = r.getSnapshot(), t = r.diagnostics();
		a.dataset.state = e.status.matchAvailable ? "available" : "waiting", l.textContent = e.status.matchAvailable ? `Partido activo · set ${e.score.set ?? "—"}` : "No hay partido activo", g("score", e.score.us === null || e.score.opponent === null ? "—" : `${e.score.us} : ${e.score.opponent}`), g("serve", e.court.serving === "ours" ? "Propio" : e.court.serving === "opponent" ? "Rival" : "—"), g("court", e.court.rotationUs === null || e.court.rotationOpponent === null ? "—" : `R${e.court.rotationUs} · Rival R${e.court.rotationOpponent}`), g("rallies", e.rally.completed === null ? "—" : String(e.rally.completed)), g("actions", e.rally.liveActions === null ? "—" : String(e.rally.liveActions)), g("updates", String(t.updates));
	}, v = () => {
		m || h || !n.classList.contains("active") || (h = !0, Promise.resolve().then(() => {
			h = !1, _();
		}));
	}, y = [
		r.subscribe("score", v),
		r.subscribe("court", v),
		r.subscribe("rally", v),
		r.subscribe("status", v)
	];
	f.addEventListener("click", () => {
		r.refresh(), _();
	});
	let b = typeof MutationObserver == "function" ? new MutationObserver(() => {
		n.classList.contains("active") && (r.refresh(), _());
	}) : null;
	b?.observe(n, {
		attributes: !0,
		attributeFilter: ["class"]
	}), n.classList.contains("active") && _();
	let x = r.dispose, S = Object.freeze({
		...r,
		dispose() {
			if (!m) {
				m = !0, b?.disconnect();
				for (let e of y) e();
				a.remove(), x(), e.VC_STATE_2059 === S && delete e.VC_STATE_2059;
			}
		}
	});
	return e.VC_STATE_2059 = S, S;
}
// src/state/live-statistics.ts
var ye = 3e3, be = 25e3, xe = (e, t) => t ? Math.round(e / t * 100) : null, Se = () => ({
	receptions: 0,
	perfect: 0,
	positive: 0,
	attacks: 0,
	kills: 0,
	errors: 0,
	blocked: 0
}), Ce = (t, n) => {
	let r = e(n);
	if (r?.team === "ours") {
		if (r.skill === "R") {
			if (![
				"#",
				"+",
				"!",
				"-",
				"/",
				"="
			].includes(String(r.evaluation))) return;
			t.receptions++, r.evaluation === "#" && t.perfect++, (r.evaluation === "#" || r.evaluation === "+") && t.positive++;
		} else if (r.skill === "A") {
			if (![
				"#",
				"+",
				"!",
				"-",
				"/",
				"="
			].includes(String(r.evaluation))) return;
			t.attacks++, r.evaluation === "#" && t.kills++, r.evaluation === "=" && t.errors++, r.evaluation === "/" && t.blocked++;
		}
	}
}, we = (e) => Object.freeze({
	attempts: e.receptions,
	perfect: e.perfect,
	positive: e.positive,
	positivePct: xe(e.positive, e.receptions),
	perfectPct: xe(e.perfect, e.receptions)
}), Te = (e) => Object.freeze({
	attempts: e.attacks,
	kills: e.kills,
	errors: e.errors,
	blocked: e.blocked,
	efficiencyPct: xe(e.kills - e.errors - e.blocked, e.attacks)
}), Ee = (e, t) => Object.freeze({
	attempts: e,
	successes: t,
	percent: xe(t, e)
});
function De(r) {
	let i = e(r), a = Number.isSafeInteger(i?.currentSet) && Number(i?.currentSet) > 0 ? Number(i?.currentSet) : null, o = e(t(i?.sets).find((t) => a !== null && e(t)?.number === a)), s = t(o?.rallies), c = Se(), l = Se(), u = 0, d = 0, f = 0, p = 0, m = 0, h = 0, g = !1;
	if (o) for (let r of s) {
		if (m >= ye) {
			g = !0;
			break;
		}
		let i = e(r);
		if (m++, !i) continue;
		let a = i.winner, o = i.servingBefore;
		n(a) && n(o) && (o === "opponent" ? (u++, a === "ours" && d++) : (f++, a === "ours" && p++));
		for (let e of t(i.actions)) {
			if (h >= be) {
				g = !0;
				break;
			}
			h++, Ce(c, e);
		}
		if (g) break;
	}
	let _ = t(e(i?.liveRally)?.actions);
	for (let e of _.slice(0, be)) Ce(l, e);
	_.length > be && (g = !0);
	let v = {
		receptions: c.receptions + l.receptions,
		perfect: c.perfect + l.perfect,
		positive: c.positive + l.positive,
		attacks: c.attacks + l.attacks,
		kills: c.kills + l.kills,
		errors: c.errors + l.errors,
		blocked: c.blocked + l.blocked
	};
	return Object.freeze({
		available: !!o,
		set: o ? a : null,
		completeRallies: s.length,
		examinedRallies: m,
		examinedActions: h,
		truncated: g,
		sideOut: Ee(u, d),
		breakPoint: Ee(f, p),
		reception: we(c),
		attack: Te(c),
		provisional: Object.freeze({
			actions: _.length,
			receptions: l.receptions,
			attacks: l.attacks,
			reception: we(v),
			attack: Te(v)
		})
	});
}
// src/state/shared-match-context.ts
var Oe = Object.freeze([]);
function ke(n, r) {
	let i = e(n), a = e(r) || e(t(i?.sets).find((t) => e(t) && Number(e(t)?.number) === Number(i?.currentSet))), o = e(i?.liveRally), s = Array.isArray(o?.actions) ? o.actions : Oe, c = t(a?.rallies);
	return Object.freeze({
		readOnly: !0,
		match: i,
		set: a,
		liveActions: s,
		currentSet: i?.currentSet ?? null,
		phase: i?.status ?? null,
		serving: i?.servingTeam ?? null,
		rotationUs: i?.rotationNo ?? null,
		rotationOpponent: i?.opponentRotationNo ?? null,
		scoreUs: a?.scoreUs ?? null,
		scoreOpponent: a?.scoreOpponent ?? null,
		closedRallies: c.length,
		liveActionCount: s.length,
		lastRally: c[c.length - 1] ?? null,
		lastAction: s[s.length - 1] ?? null
	});
}
function Ae(e, t) {
	return e.match === t.match && e.set === t.set && e.liveActions === t.liveActions && Object.is(e.currentSet, t.currentSet) && Object.is(e.phase, t.phase) && Object.is(e.serving, t.serving) && Object.is(e.rotationUs, t.rotationUs) && Object.is(e.rotationOpponent, t.rotationOpponent) && Object.is(e.scoreUs, t.scoreUs) && Object.is(e.scoreOpponent, t.scoreOpponent) && e.closedRallies === t.closedRallies && e.liveActionCount === t.liveActionCount && e.lastRally === t.lastRally && e.lastAction === t.lastAction;
}
function je(t, n, r, i) {
	let a = Number(n) || Number(r);
	return e(t.find((t) => e(t) && Number(e(t)?.id) === a)) || e(i) || e(t[0]) || null;
}
// src/state/shared-match-context-runtime.ts
var Me = /* @__PURE__ */ new WeakMap();
function Ne(e) {
	let t = Me.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.6.1",
		readOnly: !0,
		singleNativeSource: !0,
		getActive: () => T(e),
		getSet: (t) => E(e, t),
		capture: ke,
		current: Ae,
		selectAnalysisMatch: je
	});
	return Me.set(e, n), e.VC_MATCH_CONTEXT_2061 ||= n, n;
}
function Pe(e) {
	let t = T(e), n = e.VC_MATCH_CONTEXT_2061;
	if (n?.VERSION === "20.6.1" && n.readOnly === !0 && n.singleNativeSource === !0) try {
		let e = n.getActive();
		if (e === t) return e;
	} catch {}
	return t;
}
// src/state/render-performance.ts
var Fe = [
	"scouting-live",
	"scouting-boxscore",
	"data-engine",
	"rally-search"
], Ie = /* @__PURE__ */ new WeakMap(), Le = () => ({
	requests: 0,
	rendered: 0,
	skipped: 0,
	failures: 0,
	lastMs: 0,
	maxMs: 0,
	averageMs: 0
}), Re = (e) => Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0;
function ze(e) {
	let t = Ie.get(e);
	if (t) return t;
	let n = new Map(Fe.map((e) => [e, Le()])), r = Object.freeze({
		VERSION: "20.5.28",
		readOnly: !0,
		observe(e, t, r = 0) {
			let i = n.get(e);
			i && (i.requests++, t === "skip" ? i.skipped++ : t === "error" ? i.failures++ : (i.rendered++, i.lastMs = Re(r), i.averageMs += (i.lastMs - i.averageMs) / i.rendered, i.maxMs = Math.max(i.maxMs, i.lastMs)));
		},
		diagnostics: () => {
			let e = {};
			for (let t of Fe) {
				let r = n.get(t);
				e[t] = Object.freeze({
					...r,
					averageMs: Math.round(r.averageMs * 100) / 100
				});
			}
			return Object.freeze({
				readOnly: !0,
				areas: Object.freeze(e)
			});
		}
	});
	return Ie.set(e, r), e.VC_RENDER_METRICS_20528 = r, r;
}
function Be(e) {
	let t = null, n = -Infinity, r = Le(), i = e.staleAfterMs ?? 5e3, a = () => {
		let t = e.now();
		return Number.isFinite(t) ? t : Date.now();
	};
	return Object.freeze({
		render(o, s, c = !1) {
			let l = a();
			if (r.requests++, !c && t === o && l - n < i) return r.skipped++, e.report?.("skip", 0), !1;
			try {
				return s(), t = o, n = a(), r.rendered++, r.lastMs = Re(n - l), r.maxMs = Math.max(r.maxMs, r.lastMs), r.averageMs += (r.lastMs - r.averageMs) / r.rendered, e.report?.("render", r.lastMs), !0;
			} catch (n) {
				throw t = null, r.failures++, e.report?.("error", 0), n;
			}
		},
		invalidate() {
			t = null, n = -Infinity;
		},
		diagnostics: () => Object.freeze({
			...r,
			averageMs: Math.round(r.averageMs * 100) / 100
		})
	});
}
// src/state/live-statistics-runtime.ts
function Ve(e) {
	let t = e.document, n = t.getElementById("vc20510-live-stats"), r = t.getElementById("scout-workspace-v900"), i = t.getElementById("v900-phase-scout"), a = e.VC_STATE_2059;
	if (!n || !r || !i || !a) return null;
	if (e.VC_LIVE_STATS_20510) return e.VC_LIVE_STATS_20510;
	let o = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, s = o("div", "vc20510-status", "Esperando partido activo");
	s.setAttribute("role", "status");
	let c = o("div", "vc20510-grid"), l = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["so", "SIDE-OUT"],
		["bp", "BREAK POINT"],
		["receive", "RECEPCIÓN (+/#)"],
		["attack", "EFICIENCIA ATAQUE"]
	]) {
		let n = o("div", "vc20510-metric"), r = o("small", "", t), i = o("strong", "", "—"), a = o("span", "vc20510-metric-detail", "Sin datos");
		n.append(r, i, a), c.append(n), l.set(e, {
			value: i,
			detail: a
		});
	}
	let u = o("div", "vc20510-open", "Rally abierto: sin acciones"), d = o("p", "vc20510-note", "SO y BP solo incluyen rallies cerrados. La recepción y el ataque muestran una vista provisional si hay acciones del rally abierto.");
	n.append(s, c, u, d);
	let f = !1, p = !1, m = null, h = ze(e), g = Be({
		now: () => e.performance?.now?.() ?? Date.now(),
		report: (e, t) => h.observe("scouting-live", e, t)
	}), _ = () => r.classList.contains("active") && !i.classList.contains("hidden"), v = (e, t, n) => {
		let r = l.get(e);
		r && (r.value.textContent !== t && (r.value.textContent = t), r.detail.textContent !== n && (r.detail.textContent = n));
	}, y = (e) => e === null ? "—" : `${e}%`, b = (e, t = !1) => {
		if (f) return;
		let r = JSON.stringify(e);
		g.render(r, () => {
			n.dataset.state = e.available ? e.truncated ? "partial" : e.provisional.receptions || e.provisional.attacks ? "provisional" : "available" : "waiting", s.textContent = e.available ? `SET ${e.set} · ${e.completeRallies} rallies cerrados${e.truncated ? " · CÁLCULO PARCIAL" : ""}` : "No hay un set activo con datos", v("so", y(e.sideOut.percent), `${e.sideOut.successes} ganados / ${e.sideOut.attempts} recepciones de saque`), v("bp", y(e.breakPoint.percent), `${e.breakPoint.successes} ganados / ${e.breakPoint.attempts} saques propios`);
			let t = e.provisional.receptions > 0, r = e.provisional.attacks > 0, i = t ? e.provisional.reception : e.reception, a = r ? e.provisional.attack : e.attack;
			v("receive", y(i.positivePct), `${i.positive}/${i.attempts} positivas${t ? " · PROVISIONAL" : ""}`), v("attack", y(a.efficiencyPct), `${a.kills} puntos · ${a.errors + a.blocked} errores/bloqueos · ${a.attempts} intentos${r ? " · PROVISIONAL" : ""}`), u.textContent = `Rally abierto: ${e.provisional.actions} acciones · ${e.provisional.receptions} recepciones · ${e.provisional.attacks} ataques (sin cerrar)`;
		}, t);
	}, x = (t = !1) => {
		let n = e.VC_SCOUT_PROJECTIONS_20522;
		t && n?.invalidate();
		let r = n ? n.getLiveStatistics() : De(Pe(e));
		return m = r, _() && b(r, t), r;
	}, S = () => x(!0), C = a.subscribe("change", () => {
		f || p || !_() || (p = !0, Promise.resolve().then(() => {
			p = !1, !f && _() && x();
		}));
	}), w = typeof MutationObserver == "function" ? new MutationObserver(() => {
		_() && x();
	}) : null;
	w?.observe(r, {
		attributes: !0,
		attributeFilter: ["class"]
	}), w?.observe(i, {
		attributes: !0,
		attributeFilter: ["class"]
	}), _() && x();
	let T = Object.freeze({
		version: "20.5.10",
		readOnly: !0,
		getReport: () => m,
		refresh: S,
		dispose() {
			f || (f = !0, w?.disconnect(), C(), g.invalidate(), n.replaceChildren(), m = null, e.VC_LIVE_STATS_20510 === T && delete e.VC_LIVE_STATS_20510);
		}
	});
	return e.VC_LIVE_STATS_20510 = T, T;
}
// src/state/player-boxscore.ts
var He = 2e4, Ue = 6e4, We = 80, Ge = /* @__PURE__ */ new Set([
	"#",
	"+",
	"!",
	"-",
	"/",
	"="
]), Ke = () => ({
	actions: 0,
	s: 0,
	aces: 0,
	sErrors: 0,
	r: 0,
	rPerfect: 0,
	rPositive: 0,
	a: 0,
	kills: 0,
	aErrors: 0,
	blocked: 0,
	b: 0,
	bPoints: 0,
	d: 0,
	e: 0
}), qe = (e, t) => t ? Math.round(e / t * 100) : null, Je = (e) => {
	if (typeof e == "number" && Number.isSafeInteger(e) && e > 0) return e;
	if (typeof e == "string" && /^\d{1,15}$/.test(e)) {
		let t = Number(e);
		return Number.isSafeInteger(t) && t > 0 ? t : null;
	}
	return null;
}, Ye = (e) => {
	let t = typeof e == "number" && Number.isSafeInteger(e) ? String(e) : typeof e == "string" ? e.trim() : "";
	return /^\d{1,3}$/.test(t) ? t : null;
}, Xe = (e) => typeof e == "string" ? e.trim().slice(0, 50) : "";
function Ze(e, t) {
	let n = Je(e.playerId), r = Xe(e.opponentPlayerUid), i = Ye(e.playerNumberSnapshot), a = Xe(e.playerLabel), o = Ye((a.match(/^#?\s*(\d{1,3})(?:\D|$)/) || [])[1]), s = i || (t === "opponent" ? o : null), c = Xe(e.playerNameSnapshot) || a.replace(/^#?\s*\d{1,3}\s*[·-]?\s*/, "") || "", l = t === "ours" && n !== null ? `id:${n}` : t === "opponent" && r ? `uid:${r}` : s === null ? "unidentified" : `num:${s}`;
	return {
		key: l,
		number: s,
		name: l === "unidentified" ? "Sin identificar" : c,
		identified: l !== "unidentified"
	};
}
var Qe = (e, t) => {
	let n = t.skill, r = t.evaluation;
	return !Ge.has(String(r)) || ![
		"S",
		"R",
		"A",
		"B",
		"D",
		"E"
	].includes(String(n)) ? !1 : (e.actions++, n === "S" ? (e.s++, r === "#" && e.aces++, r === "=" && e.sErrors++) : n === "R" ? (e.r++, r === "#" && e.rPerfect++, (r === "#" || r === "+") && e.rPositive++) : n === "A" ? (e.a++, r === "#" && e.kills++, r === "=" && e.aErrors++, r === "/" && e.blocked++) : n === "B" ? (e.b++, r === "#" && e.bPoints++) : n === "D" ? e.d++ : n === "E" && e.e++, !0);
}, $e = (e) => Object.freeze({
	attempts: e.a,
	kills: e.kills,
	errors: e.aErrors,
	blocked: e.blocked,
	efficiencyPct: qe(e.kills - e.aErrors - e.blocked, e.a)
}), et = (e, t) => Object.freeze({
	attempts: e,
	won: t,
	percent: qe(t, e)
});
function tt(i, a) {
	let o = e(i), s = a.team === "opponent" ? "opponent" : "ours", c = a.scope === "match" ? "match" : "current", l = r(a.rotation) ? a.rotation : null, u = Object.freeze({
		team: s,
		scope: c,
		rotation: l
	}), d = Je(o?.currentSet), f = t(o?.sets), p = c === "match" ? f : f.filter((t) => d !== null && Je(e(t)?.number) === d), m = !!o && p.some((t) => !!e(t)), h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map(), _ = Ke();
	for (let e of [
		1,
		2,
		3,
		4,
		5,
		6
	]) g.set(e, {
		...Ke(),
		rotation: e,
		rallies: 0,
		so: 0,
		soWon: 0,
		bp: 0,
		bpWon: 0
	});
	let v = 0, y = 0, b = 0, x = 0, S = 0, C = !1, w = !1;
	main: for (let i of p) {
		let a = e(i);
		if (a) for (let i of t(a.rallies)) {
			if (v >= He) {
				C = !0;
				break main;
			}
			v++;
			let a = e(i);
			if (!a) continue;
			let o = s === "ours" ? a.rotationBefore : a.opponentRotationBefore, c = r(o) ? o : null;
			if (c !== null) {
				let e = g.get(c);
				e.rallies++, n(a.servingBefore) && n(a.winner) && (a.servingBefore === s ? (e.bp++, a.winner === s && e.bpWon++) : (e.so++, a.winner === s && e.soWon++));
			}
			for (let n of t(a.actions)) {
				if (y >= Ue) {
					C = !0;
					break main;
				}
				y++;
				let t = e(n);
				if (!t || t.team !== s || (c === null && S++, c !== null && Qe(g.get(c), t), l !== null && c !== l)) continue;
				let r = Ze(t, s), i = r.key, a = h.get(i);
				!a && h.size >= We ? (w = !0, Qe(_, t) && (b++, r.identified || x++)) : (a || (a = {
					...Ke(),
					...r
				}, h.set(i, a)), !a.number && r.number && (a.number = r.number), !a.name && r.name && (a.name = r.name), Qe(a, t) && (b++, a.identified || x++));
			}
		}
	}
	let T = [...h.values()].filter((e) => e.actions > 0).sort((e, t) => e.identified === t.identified ? (e.number === null ? Infinity : Number(e.number)) - (t.number === null ? Infinity : Number(t.number)) || e.name.localeCompare(t.name, "es") || e.key.localeCompare(t.key) : e.identified ? -1 : 1).slice(0, We).map((e) => Object.freeze({
		key: e.key,
		number: e.number,
		name: e.name || "Jugador sin nombre",
		identified: e.identified,
		actions: e.actions,
		serve: Object.freeze({
			attempts: e.s,
			aces: e.aces,
			errors: e.sErrors
		}),
		receive: Object.freeze({
			attempts: e.r,
			perfect: e.rPerfect,
			positive: e.rPositive,
			positivePct: qe(e.rPositive, e.r),
			perfectPct: qe(e.rPerfect, e.r)
		}),
		attack: $e(e),
		block: Object.freeze({
			attempts: e.b,
			points: e.bPoints
		}),
		digs: e.d,
		sets: e.e
	})), E = [...g.values()].map((e) => Object.freeze({
		rotation: e.rotation,
		rallies: e.rallies,
		sideOut: et(e.so, e.soWon),
		breakPoint: et(e.bp, e.bpWon),
		attack: $e(e)
	})), D = t(e(o?.liveRally)?.actions).filter((t) => e(t)?.team === s).length;
	return Object.freeze({
		available: m,
		filters: u,
		players: Object.freeze(T),
		rotations: Object.freeze(E),
		ralliesExamined: v,
		actionsExamined: y,
		selectedActions: b,
		unattributedActions: x,
		missingRotationActions: S,
		pendingActions: D,
		truncated: C,
		playersTruncated: w
	});
}
// src/state/player-boxscore-runtime.ts
function nt(e) {
	let t = e.document, n = t.getElementById("vc20511-boxscore"), r = t.getElementById("scout-workspace-v900"), i = t.getElementById("v900-phase-analyze"), a = e.VC_STATE_2059;
	if (!n || !r || !i || !a) return null;
	if (e.VC_PLAYER_BOXSCORE_20511) return e.VC_PLAYER_BOXSCORE_20511;
	let o = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, s = o("div", "vc20511-head"), c = o("div");
	c.append(o("small", "", "BOXSCORE PROFESIONAL · V20.5.11"), o("h3", "", "Jugadores y rotaciones")), s.append(c, o("span", "vc20511-chip", "Solo acciones confirmadas"));
	let l = o("div", "vc20511-controls"), u = (e, t, n) => {
		let r = o("label");
		r.append(o("span", "", e));
		let i = o("select");
		i.setAttribute("aria-label", n);
		for (let [e, n] of t) {
			let t = o("option", "", n);
			t.value = e, i.append(t);
		}
		return r.append(i), l.append(r), i;
	}, d = u("Equipo", [["ours", "Nuestro equipo"], ["opponent", "Rival"]], "Filtrar equipo"), f = u("Periodo", [["current", "Set actual"], ["match", "Partido completo"]], "Filtrar periodo"), p = u("Rotación", [
		["0", "Todas"],
		["1", "P1"],
		["2", "P2"],
		["3", "P3"],
		["4", "P4"],
		["5", "P5"],
		["6", "P6"]
	], "Filtrar rotación");
	d.value = "ours", f.value = "current", p.value = "0";
	let m = o("p", "vc20511-status", "Esperando partido activo");
	m.setAttribute("role", "status");
	let h = o("div", "vc20511-scroll"), g = o("h4", "", "Rendimiento por rotación"), _ = o("div", "vc20511-scroll vc20511-rotation-scroll"), v = o("p", "vc20511-note", "Datos del scouting confirmado; no se infieren puntos a partir de códigos #. P1–P6 corresponde a la rotación del equipo seleccionado al inicio de cada rally.");
	n.append(s, l, m, h, g, _, v);
	let y = !1, b = !1, x = null, S = ze(e), C = Be({
		now: () => e.performance?.now?.() ?? Date.now(),
		report: (e, t) => S.observe("scouting-boxscore", e, t)
	}), w = () => r.classList.contains("active") && !i.classList.contains("hidden"), T = (e) => e === null ? "—" : `${e}%`, E = (e, t, n = "td") => e.append(o(n, "", t)), D = (e) => {
		let t = o("table", "vc20511-table"), n = o("thead"), r = o("tr");
		for (let t of e) E(r, t, "th");
		n.append(r), t.append(n);
		let i = o("tbody");
		return t.append(i), {
			grid: t,
			tbody: i
		};
	}, O = (e, t = !1) => {
		y || C.render(JSON.stringify(e), () => {
			n.dataset.state = e.available ? e.truncated || e.playersTruncated ? "partial" : "available" : "waiting", m.textContent = e.available ? `${e.players.length} jugadores · ${e.selectedActions} acciones evaluadas · ${e.ralliesExamined} rallies examinados` + (e.unattributedActions ? ` · ${e.unattributedActions} sin identificar` : "") + (e.missingRotationActions ? ` · ${e.missingRotationActions} sin rotación` : "") + (e.pendingActions ? ` · ${e.pendingActions} acciones abiertas (excluidas)` : "") + (e.truncated || e.playersTruncated ? " · RESULTADOS PARCIALES" : "") : "No hay datos confirmados del periodo seleccionado.";
			let t = D([
				"JUGADOR",
				"SAQ · #/=",
				"REC · +/#",
				"ATA · K/EFF",
				"BLQ · #",
				"D/E",
				"ACC."
			]);
			for (let n of e.players) {
				let e = o("tr");
				E(e, `${n.number === null ? "—" : "#" + n.number} · ${n.name}`), E(e, `${n.serve.attempts} · ${n.serve.aces}/${n.serve.errors}`), E(e, `${n.receive.attempts} · ${T(n.receive.positivePct)} / ${T(n.receive.perfectPct)}`), E(e, `${n.attack.attempts} · ${n.attack.kills}/${T(n.attack.efficiencyPct)}`), E(e, `${n.block.attempts} · ${n.block.points}`), E(e, `${n.digs}/${n.sets}`), E(e, String(n.actions)), t.tbody.append(e);
			}
			if (!e.players.length) {
				let e = o("tr"), n = o("td", "", "No hay acciones confirmadas con estos filtros.");
				n.setAttribute("colspan", "7"), e.append(n), t.tbody.append(e);
			}
			h.replaceChildren(t.grid);
			let r = D([
				"ROT.",
				"RALLIES",
				"SO · G/T",
				"BP · G/T",
				"ATA · K/EFF"
			]);
			for (let t of e.rotations) {
				let n = o("tr", e.filters.rotation === t.rotation ? "vc20511-selected" : "");
				E(n, `P${t.rotation}`), E(n, String(t.rallies)), E(n, `${T(t.sideOut.percent)} · ${t.sideOut.won}/${t.sideOut.attempts}`), E(n, `${T(t.breakPoint.percent)} · ${t.breakPoint.won}/${t.breakPoint.attempts}`), E(n, `${t.attack.attempts} · ${t.attack.kills}/${T(t.attack.efficiencyPct)}`), r.tbody.append(n);
			}
			_.replaceChildren(r.grid);
		}, t);
	}, k = (t = !1) => {
		let n = {
			team: d.value === "opponent" ? "opponent" : "ours",
			scope: f.value === "match" ? "match" : "current",
			rotation: /^[1-6]$/.test(p.value) ? Number(p.value) : null
		}, r = e.VC_SCOUT_PROJECTIONS_20522;
		t && r?.invalidate();
		let i = r ? r.getPlayerBoxscore(n) : tt(Pe(e), n);
		return x = i, w() && O(i, t), i;
	}, A = () => k(!0), j = a.subscribe("change", () => {
		y || b || !w() || (b = !0, Promise.resolve().then(() => {
			b = !1, !y && w() && k();
		}));
	}), M = () => k(!0);
	for (let e of [
		d,
		f,
		p
	]) e.addEventListener("change", M);
	let N = typeof MutationObserver == "function" ? new MutationObserver(() => {
		w() && k();
	}) : null;
	N?.observe(r, {
		attributes: !0,
		attributeFilter: ["class"]
	}), N?.observe(i, {
		attributes: !0,
		attributeFilter: ["class"]
	}), w() && k();
	let P = Object.freeze({
		version: "20.5.11",
		readOnly: !0,
		getReport: () => x,
		refresh: A,
		dispose() {
			if (!y) {
				y = !0, N?.disconnect(), j();
				for (let e of [
					d,
					f,
					p
				]) e.removeEventListener("change", M);
				C.invalidate(), n.replaceChildren(), x = null, e.VC_PLAYER_BOXSCORE_20511 === P && delete e.VC_PLAYER_BOXSCORE_20511;
			}
		}
	});
	return e.VC_PLAYER_BOXSCORE_20511 = P, P;
}
// src/state/scouting-projections.ts
var rt = 8;
function it(e, t) {
	let n = null, i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Set(), o = 0, s = 0, c = 0, l = 0, u = !1, d = () => {
		u || (o++, l++, n = null, i.clear());
	}, f = t.subscribe("change", d), p = Object.freeze({
		version: "20.5.22",
		readOnly: !0,
		getSnapshot: () => t.getSnapshot(),
		subscribe: (e, n) => {
			if (u) return () => {};
			let r = t.subscribe(e, n);
			return a.add(r), () => {
				r(), a.delete(r);
			};
		},
		getLiveStatistics() {
			if (u) throw Error("La vista de scouting está cerrada.");
			return n ? (c++, n) : (n = De(Pe(e)), s++, n);
		},
		getPlayerBoxscore(t) {
			if (u) throw Error("La vista de scouting está cerrada.");
			let n = t.team === "opponent" ? "opponent" : "ours", a = t.scope === "match" ? "match" : "current", o = r(t.rotation) ? t.rotation : null, l = `${n}:${a}:${o ?? 0}`, d = i.get(l);
			if (d) return c++, d;
			let f = tt(Pe(e), {
				team: n,
				scope: a,
				rotation: o
			});
			if (s++, i.size >= rt) {
				let e = i.keys().next().value;
				e !== void 0 && i.delete(e);
			}
			return i.set(l, f), f;
		},
		invalidate: d,
		diagnostics: () => Object.freeze({
			readOnly: !0,
			generation: o,
			calculations: s,
			cacheHits: c,
			invalidations: l,
			playerCacheEntries: i.size,
			hasLiveCache: n !== null
		}),
		dispose() {
			if (!u) {
				u = !0, f();
				for (let e of a) e();
				a.clear(), n = null, i.clear(), e.VC_SCOUT_PROJECTIONS_20522 === p && delete e.VC_SCOUT_PROJECTIONS_20522;
			}
		}
	});
	return p;
}
function at(e) {
	if (e.VC_SCOUT_PROJECTIONS_20522) return e.VC_SCOUT_PROJECTIONS_20522;
	let t = e.VC_STATE_2059;
	if (!t) return null;
	let n = it(e, t);
	return e.VC_SCOUT_PROJECTIONS_20522 = n, n;
}
// src/state/analysis-query.ts
var ot = Object.freeze([
	"code",
	"skill",
	"player",
	"evaluation",
	"ownRotation",
	"rivalRotation",
	"reception",
	"setter",
	"attacker",
	"tempo",
	"combo",
	"startZone",
	"endZone",
	"outcome",
	"video",
	"status"
]), st = (e) => String(e ?? "").trim(), ct = (e) => Array.isArray(e) ? e : [], U = (e) => st(e).toLocaleLowerCase("es"), lt = (e) => e === "ours" || e === "opponent" ? e : null;
function ut(e) {
	let t = e || {};
	return Object.fromEntries(ot.map((e) => [e, st(t[e]).slice(0, e === "code" ? 100 : 80)]));
}
function dt(e, t = {}) {
	let n = ut(t), r = lt(t.team), i = st(t.set), a = st(t.rotation), o = st(t.phase).toUpperCase(), s = U(n.code), c = !!(s || n.skill || n.player || n.evaluation || n.startZone || n.endZone || n.video), l = !!(n.setter || n.attacker || n.tempo || n.combo), u = l || !!n.reception, d = [], f = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map(), m = /* @__PURE__ */ new Map();
	for (let t of ct(e?.chains)) m.has(t.rallyKey) || m.set(t.rallyKey, []), m.get(t.rallyKey).push(t);
	let h = (e) => e && (!r || e.team === r) && (!n.skill || e.skill === n.skill) && (!n.evaluation || e.evaluation === n.evaluation) && (!n.player || U(e.player) === U(n.player)) && (!s || [
		e.code,
		e.skillRaw,
		e.fields?.attackCode,
		e.fields?.specialCode,
		e.fields?.startZone?.code,
		e.fields?.endZone?.code,
		e.fields?.setTarget?.code,
		e.fields?.contactZone?.code,
		e.fields?.combo,
		e.fields?.direction
	].some((e) => U(e).includes(s))) && (!n.startZone || e.fields?.startZone?.code === n.startZone.toUpperCase().replace(/^([^Z])/, "Z$1")) && (!n.endZone || e.fields?.endZone?.code === n.endZone.toUpperCase().replace(/^([^Z])/, "Z$1")) && (!n.video || (n.video === "yes" ? !!e.video : !e.video)), g = (e) => e && (!r || e.team === r) && (!n.setter || U(e.setter?.player) === U(n.setter)) && (!n.attacker || U(e.attack?.player) === U(n.attacker)) && (!n.tempo || U(e.tempo || e.attack?.fields?.attackTempo) === U(n.tempo)) && (!n.combo || U(e.combo) === U(n.combo)) && (!n.reception || e.reception?.evaluation === n.reception);
	for (let t of ct(e?.rallies)) {
		if (n.status !== "all" && n.status === "open" != !t.closed || i && String(t.set) !== i || n.ownRotation && String(t.ownRotation || "") !== n.ownRotation || n.rivalRotation && String(t.rivalRotation || "") !== n.rivalRotation || a && String((r === "opponent" ? t.rivalRotation : t.ownRotation) || "") !== a || o && (!r || !t.serving || (t.serving === r ? "K2" : "K1") !== o) || n.outcome && t.winner !== n.outcome) continue;
		let e = t.contacts.filter((e) => !r || e.team === r), s = (m.get(t.key) || []).filter(g), _;
		if (u) {
			let t = /* @__PURE__ */ new Set();
			for (let e of s) for (let n of [
				e.reception,
				e.setter,
				e.attack
			]) n && t.add(n.key);
			if (n.reception && !l) for (let r of e) r.skill === "R" && r.evaluation === n.reception && t.add(r.key);
			let r = new Set(s.map((e) => e.possessionKey));
			if (n.reception && !l) for (let t of e) t.skill === "R" && t.evaluation === n.reception && t.possessionKey && r.add(t.possessionKey);
			_ = e.filter((e) => r.has(e.possessionKey) && (!c || h(e)) && (!c || !n.skill || t.has(e.key))), c || (_ = e.filter((e) => t.has(e.key)));
		} else _ = e.filter(h);
		if (!c && !u || _.length) {
			d.push(t);
			for (let e of _) f.set(e.key, e);
			for (let e of s) (!c || _.some((t) => t.possessionKey && t.possessionKey === e.possessionKey)) && p.set(e.key, e);
		}
	}
	let _ = [...f.values()], v = [...p.values()], y = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map();
	for (let e of _) {
		let t = st(e.skill) || "?", n = st(e.player) || "Sin identificar";
		y.set(t, (y.get(t) || 0) + 1), b.set(n, (b.get(n) || 0) + 1);
	}
	let x = _.filter((e) => e.skill === "A" && e.evaluation), S = x.filter((e) => e.evaluation === "#").length, C = x.filter((e) => e.evaluation === "=").length, w = x.filter((e) => e.evaluation === "/").length, T = x.length ? Math.round((S - C - w) / x.length * 1e3) / 10 : null;
	return {
		rallies: d,
		contacts: _,
		chains: v,
		statistics: {
			rallies: d.length,
			contacts: _.length,
			chains: v.length,
			videoContacts: _.filter((e) => e.video).length,
			missingEvaluation: _.filter((e) => !e.evaluation).length,
			attackRated: x.length,
			kills: S,
			errors: C,
			blocked: w,
			efficiency: T,
			bySkill: [...y].sort((e, t) => t[1] - e[1]),
			byPlayer: [...b].sort((e, t) => t[1] - e[1])
		},
		filters: n,
		target: r,
		matchId: st(e?.matchId)
	};
}
// src/state/analysis-query-runtime.ts
var ft = /* @__PURE__ */ new WeakMap(), pt = /* @__PURE__ */ new WeakMap();
function mt(e) {
	let t = ft.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = () => {
		try {
			let t = e.performance?.now?.();
			return Number.isFinite(t) ? t : Date.now();
		} catch {
			return Date.now();
		}
	}, l = Object.freeze({
		VERSION: "20.5.23",
		readOnly: !0,
		query(e, t = {}) {
			let l = c();
			try {
				return dt(e, t);
			} catch (e) {
				throw r++, e;
			} finally {
				let e = c() - l;
				a = Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0, n++, o += (a - o) / n, s = Math.max(s, a), a > 16 && i++;
			}
		},
		diagnostics: () => Object.freeze({
			readOnly: !0,
			queries: n,
			failures: r,
			slowQueries: i,
			lastMs: a,
			averageMs: Math.round(o * 100) / 100,
			maxMs: s,
			budgetMs: 16
		})
	});
	return ft.set(e, l), e.VC_ANALYSIS_QUERY_20523 = l, l;
}
function ht(e) {
	let t = pt.get(e);
	if (t) return t;
	let n = e.document, r = n.getElementById("v11-management");
	if (!r) return null;
	let i = n.getElementById("vc60-diagnostics"), a = i || r, o = e.VC_ANALYSIS_QUERY_20523 || mt(e), s = (e, t = "", r = "") => {
		let i = n.createElement(e);
		return i.className = t, i.textContent = r, i;
	}, c = s("section", "vc20523-query-metrics");
	c.id = "vc20523-query-metrics";
	let l = s("div", "vc20523-heading"), u = s("div");
	u.append(s("small", "", "V20.5.31 · ANÁLISIS"), s("h3", "", "Rendimiento del Data Engine y búsquedas")), l.append(u, s("span", "", "Solo lectura"));
	let d = s("p", "", "Mediciones locales de normalización, filtros, índices y exportación CSV. La sección visual inferior mide solo actualizaciones de interfaz; no incluye vídeo, descargas ni sincronización."), f = s("div", "vc20523-values"), p = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["queries", "Consultas"],
		["last", "Última"],
		["average", "Media"],
		["max", "Máxima"],
		["slow", "Más de 16 ms"],
		["failures", "Errores"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), f.append(n), p.set(e, r);
	}
	let m = s("h4", "vc20524-subheading", "Normalización del Data Engine"), h = s("div", "vc20523-values"), g = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["normalizations", "Normalizaciones"],
		["last", "Última"],
		["average", "Media"],
		["max", "Máxima"],
		["slow", "Más de 16 ms"],
		["failures", "Errores"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), h.append(n), g.set(e, r);
	}
	let _ = s("h4", "vc20524-subheading", "Filtros, métricas, K1/K2 y cobertura"), v = s("div", "vc20523-values"), y = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["operations", "Operaciones"],
		["filters", "Filtros"],
		["evaluations", "Evaluaciones"],
		["points", "K1/K2"],
		["coverage", "Cobertura"],
		["reconciliations", "Conciliaciones"],
		["average", "Media"],
		["slow", "Más de 16 ms"],
		["failures", "Errores"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), v.append(n), y.set(e, r);
	}
	let b = s("h4", "vc20524-subheading", "Exportación CSV e índices temporales"), x = s("div", "vc20523-values"), S = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["exports", "CSV generados"],
		["last", "Último CSV"],
		["average", "Media CSV"],
		["failures", "Errores CSV"],
		["builds", "Índices creados"],
		["hits", "Índices reutilizados"],
		["invalidations", "Índices invalidados"],
		["unsupported", "Datos no indexables"],
		["dimensions", "Filtros multidimensionales"],
		["avoided", "Contactos evitados"],
		["estimated", "Referencias índice (estim.)"],
		["limited", "Índices limitados"],
		["heap", "Heap JS navegador"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), x.append(n), S.set(e, r);
	}
	let C = s("h4", "vc20524-subheading", "Actualizaciones visuales de Scouting y Análisis"), w = s("p", "", "Recuentos desde que abriste la aplicación: actualizaciones realizadas y repeticiones evitadas. No son pruebas de velocidad del dispositivo ni datos de partidos."), T = s("div", "vc20523-values"), E = [
		["scouting-live", "Scouting LIVE"],
		["scouting-boxscore", "Boxscore"],
		["data-engine", "Data Engine"],
		["rally-search", "Búsqueda táctica"]
	], D = /* @__PURE__ */ new Map();
	for (let [e, t] of E) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), T.append(n), D.set(e, r);
	}
	let O = s("h4", "vc20524-subheading", "Vista Data Engine migrada a TypeScript"), k = s("p", "", "Plantilla de lectura sin cambios de datos. La interfaz histórica sigue disponible si el módulo nuevo falla."), A = s("div", "vc20523-values"), j = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["renders", "Plantillas TypeScript"],
		["average", "Media"],
		["slow", "Más de 16 ms"],
		["failures", "Errores de plantilla"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), A.append(n), j.set(e, r);
	}
	let M = s("h4", "vc20524-subheading", "Vista Rally Search Pro migrada a TypeScript"), N = s("p", "", "La plantilla de filtros, catálogos y secuencias se genera con Vite. Las búsquedas guardadas, los clips de vídeo y el CSV conservan sus controles históricos."), P = s("div", "vc20523-values"), F = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["renders", "Plantillas TypeScript"],
		["average", "Media"],
		["slow", "Más de 16 ms"],
		["failures", "Errores de plantilla"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), P.append(n), F.set(e, r);
	}
	let I = s("h4", "vc20524-subheading", "Controles Rally Search Pro migrados a TypeScript"), L = s("p", "", "Controladores de filtros, presets y exportación; solo recuentos locales. Las búsquedas guardadas siguen en la misma clave del navegador."), R = s("div", "vc20523-values"), ee = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["bindings", "Vistas conectadas"],
		["filters", "Cambios de filtro"],
		["saved", "Presets guardados"],
		["loaded", "Presets cargados"],
		["deleted", "Presets eliminados"],
		["exports", "CSV exportados"],
		["failures", "Errores de control"]
	]) {
		let n = s("div");
		n.append(s("small", "", t));
		let r = s("strong", "", "—");
		n.append(r), R.append(n), ee.set(e, r);
	}
	let z = s("button", "vc20523-refresh", "Actualizar medición");
	z.type = "button";
	let te = s("p", "vc20523-note", "El umbral de 16 ms es orientativo. La memoria del índice es una estimación mínima de referencias, NO memoria real atribuible al módulo. El heap JS, cuando exista, corresponde al navegador completo. No se guardan códigos, nombres ni partidos en este diagnóstico.");
	c.append(l, d, s("h4", "vc20524-subheading", "Búsqueda táctica"), f, m, h, _, v, b, x, C, w, T, O, k, A, M, N, P, I, L, R, z, te);
	let ne = n.getElementById(i ? "vc60-stat-grid" : "vc2059-observable");
	ne?.parentNode === a ? ne.insertAdjacentElement("afterend", c) : a.append(c);
	let re = !1, B = (e) => `${e.toFixed(2)} ms`, V = () => {
		if (re) return;
		let t = o.diagnostics(), n = {
			queries: String(t.queries),
			last: B(t.lastMs),
			average: B(t.averageMs),
			max: B(t.maxMs),
			slow: String(t.slowQueries),
			failures: String(t.failures)
		};
		for (let [e, t] of Object.entries(n)) {
			let n = p.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let r = e.VC_ANALYSIS_NORMALIZE_20524?.diagnostics?.(), i = {
			normalizations: String(r?.normalizations ?? 0),
			last: B(r?.lastMs ?? 0),
			average: B(r?.averageMs ?? 0),
			max: B(r?.maxMs ?? 0),
			slow: String(r?.slowNormalizations ?? 0),
			failures: String(r?.failures ?? 0)
		};
		for (let [e, t] of Object.entries(i)) {
			let n = g.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let a = e.VC_ANALYSIS_OPERATIONS_20525?.diagnostics?.(), s = {
			operations: String(a?.operations ?? 0),
			filters: String(a?.filters ?? 0),
			evaluations: String(a?.evaluations ?? 0),
			points: String(a?.points ?? 0),
			coverage: String(a?.coverage ?? 0),
			reconciliations: String(a?.reconciliations ?? 0),
			average: B(a?.averageMs ?? 0),
			slow: String(a?.slowOperations ?? 0),
			failures: String(a?.failures ?? 0)
		};
		for (let [e, t] of Object.entries(s)) {
			let n = y.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let c = e.VC_ANALYSIS_CSV_20526?.diagnostics?.(), l = e.VC_ANALYSIS_CSV_20526?.indexDiagnostics?.(), u = e.performance?.memory?.usedJSHeapSize, d = typeof u == "number" && Number.isFinite(u) && u >= 0 ? `${(u / 1048576).toFixed(1)} MiB` : "No disponible", f = {
			exports: String(c?.exports ?? 0),
			last: B(c?.lastMs ?? 0),
			average: B(c?.averageMs ?? 0),
			failures: String(c?.failures ?? 0),
			builds: String(l?.builds ?? 0),
			hits: String(l?.hits ?? 0),
			invalidations: String(l?.invalidations ?? 0),
			unsupported: String(l?.unsupported ?? 0),
			dimensions: String(l?.dimensionUses ?? 0),
			avoided: String(l?.avoidedContactScans ?? 0),
			estimated: `${((l?.lastEstimatedReferenceBytes ?? 0) / 1024).toFixed(1)} KiB`,
			limited: String(l?.skippedMemoryLimit ?? 0),
			heap: d
		};
		for (let [e, t] of Object.entries(f)) {
			let n = S.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let m = e.VC_RENDER_METRICS_20528?.diagnostics?.();
		for (let [e] of E) {
			let t = m?.areas[e], n = t ? `${t.rendered} dibujadas · ${t.skipped} evitadas · media ${B(t.averageMs)} · ${t.failures} errores` : "Sin mediciones todavía", r = D.get(e);
			r && r.textContent !== n && (r.textContent = n);
		}
		let h = e.VC_ANALYSIS_VIEW_20529?.diagnostics?.(), _ = {
			renders: String(h?.renders ?? 0),
			average: B(h?.averageMs ?? 0),
			slow: String(h?.slowRenders ?? 0),
			failures: String(h?.failures ?? 0)
		};
		for (let [e, t] of Object.entries(_)) {
			let n = j.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let v = e.VC_RALLY_VIEW_20530?.diagnostics?.(), b = {
			renders: String(v?.renders ?? 0),
			average: B(v?.averageMs ?? 0),
			slow: String(v?.slowRenders ?? 0),
			failures: String(v?.failures ?? 0)
		};
		for (let [e, t] of Object.entries(b)) {
			let n = F.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
		let x = e.VC_RALLY_CONTROLS_20531?.diagnostics?.();
		for (let e of [
			"bindings",
			"filters",
			"saved",
			"loaded",
			"deleted",
			"exports",
			"failures"
		]) {
			let t = String(x?.[e] ?? 0), n = ee.get(e);
			n && n.textContent !== t && (n.textContent = t);
		}
	};
	z.addEventListener("click", V), V();
	let H = Object.freeze({
		readOnly: !0,
		refresh: V,
		dispose() {
			re || (re = !0, z.removeEventListener("click", V), c.remove(), pt.delete(e));
		}
	});
	return pt.set(e, H), H;
}
// src/state/analysis-normalizer.ts
var gt = /* @__PURE__ */ new Set([
	"S",
	"R",
	"E",
	"A",
	"B",
	"D",
	"F",
	"C"
]), _t = /* @__PURE__ */ new Set([
	"#",
	"+",
	"!",
	"-",
	"/",
	"="
]), W = (e) => String(e ?? "").trim(), vt = (e) => e != null && W(e) !== "", yt = (e) => encodeURIComponent(W(e));
function bt(e) {
	let t = W(e).toUpperCase().match(/^Z?([1-9])([ABCD])?$/);
	return t ? {
		zone: Number(t[1]),
		quadrant: t[2] || null,
		code: "Z" + t[1] + (t[2] || "")
	} : null;
}
var xt = (e) => W(e.playerNameSnapshot || e.playerLabel || e.playerNumberSnapshot || e.playerId || e.playerNumber);
function St(r) {
	let i = [], a = [], o = [], s = [], c = [], l = e(r), u = W(l?.id), d = /* @__PURE__ */ new Set();
	for (let [r, f] of t(l?.sets).entries()) {
		let l = e(f), p = Number(l?.number), m = Number.isInteger(p) && p > 0 ? p : r + 1;
		d.has(m) && i.push({
			type: "duplicate-set",
			set: m,
			message: "Número de set duplicado"
		}), d.add(m);
		let h = /* @__PURE__ */ new Set();
		for (let [d, f] of t(l?.rallies).entries()) {
			if (!f) continue;
			let l = e(f) || {}, p = vt(l.id) ? W(l.id) : null;
			p && h.has(p) && i.push({
				type: "duplicate-rally",
				set: m,
				index: d + 1,
				message: "Identificador de rally repetido"
			}), p && h.add(p);
			let g = [
				yt(u),
				m,
				p ? "id:" + yt(p) : "pos:" + d
			].join("|"), _ = n(l.servingBefore) ? l.servingBefore : null, v = n(l.winner) ? l.winner : null, y = Number(l.rotationBefore), b = Number(l.opponentRotationBefore), x = {
				key: g,
				matchId: u,
				set: m,
				index: d + 1,
				nativeId: p,
				serving: _,
				winner: v,
				closed: !!v,
				ownRotation: Number.isInteger(y) && y >= 1 && y <= 6 ? y : null,
				rivalRotation: Number.isInteger(b) && b >= 1 && b <= 6 ? b : null,
				contacts: [],
				possessions: [],
				scoreBefore: l.scoreBefore || null,
				scoreAfter: l.scoreAfter || null,
				provenance: {
					setIndex: r,
					rallyIndex: d,
					stableId: !!p
				}
			};
			v || i.push({
				type: "unknown-winner",
				key: g,
				message: "Ganador de rally sin registrar"
			}), _ || i.push({
				type: "unknown-serve",
				key: g,
				message: "Equipo al saque no identificado"
			});
			let S = /* @__PURE__ */ new Set();
			for (let [a, s] of t(l.actions).entries()) {
				if (!s) continue;
				let t = e(s) || {}, c = n(t.team) ? t.team : null, l = W(t.skill).toUpperCase(), f = W(t.evaluation), p = vt(t.id) ? W(t.id) : null;
				p && S.has(p) && i.push({
					type: "duplicate-action",
					key: g,
					index: a,
					message: "Acción duplicada dentro del rally"
				}), p && S.add(p);
				let h = {
					startZone: bt(t.startZone),
					endZone: bt(t.endZone),
					contactZone: bt(t.contactZone),
					setTarget: bt(t.setTarget),
					tempo: W(t.setTempo),
					attackTempo: W(t.attackTempo),
					combo: W(t.attackCombo),
					setterCall: W(t.setterCall),
					direction: W(t.attackDirection),
					blockers: vt(t.blockers) ? W(t.blockers) : "",
					serveType: W(t.serveType),
					subtype: W(t.skillSubtype),
					receivedServeType: W(t.receivedServeType),
					dvSetType: W(t.dvSetType),
					attackCode: W(t.attackCode),
					endCone: W(t.endCone),
					specialCode: W(t.specialCode),
					blockTargetNumber: W(t.blockTargetNumber),
					startCoordinate: vt(t.startCoordinate) ? t.startCoordinate : null,
					endCoordinate: vt(t.endCoordinate) ? t.endCoordinate : null,
					contactCoordinate: vt(t.contactCoordinate) ? t.contactCoordinate : null
				}, _ = [
					"videoTime",
					"videoTimestamp",
					"liveVideoTime",
					"videoAction"
				].some((e) => vt(t[e]) && Number.isFinite(Number(t[e])) && Number(t[e]) >= 0), v = {
					key: g + "|" + (p ? "id:" + yt(p) : "pos:" + a),
					rallyKey: g,
					matchId: u,
					set: m,
					rallyIndex: d + 1,
					actionIndex: a,
					nativeId: p,
					team: c,
					code: W(t.code),
					skill: gt.has(l) ? l : null,
					skillRaw: l,
					evaluation: _t.has(f) ? f : null,
					evaluationRaw: f,
					player: xt(t) || null,
					fields: h,
					video: _,
					scoutMs: Number.isFinite(Number(t.scoutMs)) && vt(t.scoutMs) ? Number(t.scoutMs) : null,
					source: {
						matchId: u,
						setIndex: r,
						rallyIndex: d,
						actionIndex: a,
						stableId: !!p
					}
				};
				c || i.push({
					type: "unknown-team",
					key: v.key,
					message: "Acción sin equipo identificado"
				}), v.skill || i.push({
					type: "unknown-skill",
					key: v.key,
					message: "Fundamento desconocido"
				}), f && !v.evaluation && i.push({
					type: "unknown-evaluation",
					key: v.key,
					message: "Valoración no reconocida"
				});
				for (let e of [
					"startZone",
					"endZone",
					"contactZone",
					"setTarget"
				]) vt(t[e]) && !h[e] && i.push({
					type: "invalid-zone",
					key: v.key,
					field: e,
					message: "Zona no reconocida"
				});
				o.push(v), x.contacts.push(v);
			}
			let C = null;
			for (let e of x.contacts) {
				if (!C || !e.team || C.team !== e.team) {
					if (!e.team) {
						C = null;
						continue;
					}
					C = {
						key: x.key + "|pos:" + x.possessions.length,
						rallyKey: x.key,
						team: e.team,
						contacts: [],
						set: x.set,
						rotation: e.team === "ours" ? x.ownRotation : x.rivalRotation,
						serving: x.serving,
						winner: x.winner
					}, x.possessions.push(C), s.push(C);
				}
				C.contacts.push(e), e.possessionKey = C.key;
			}
			for (let e of x.possessions) for (let [t, n] of e.contacts.entries()) {
				if (n.skill !== "E") continue;
				let r = null, i = null;
				for (let n = t + 1; n < e.contacts.length; n++) {
					let t = e.contacts[n];
					if (t.skill === "E") break;
					if (t.skill === "A") {
						r = t;
						break;
					}
				}
				for (let n = t - 1; n >= 0; n--) if (e.contacts[n].skill === "R") {
					i = e.contacts[n];
					break;
				}
				c.push({
					key: n.key,
					team: e.team,
					rallyKey: x.key,
					possessionKey: e.key,
					rotation: e.rotation,
					setter: n,
					attack: r,
					reception: i,
					target: n.fields.setTarget,
					tempo: n.fields.tempo,
					combo: n.fields.combo || r?.fields.combo || "",
					explicitTarget: !!n.fields.setTarget
				});
			}
			a.push(x);
		}
	}
	return {
		version: "19.3.8",
		matchId: u,
		rallies: a,
		contacts: o,
		possessions: s,
		chains: c,
		issues: i,
		count: {
			rallies: a.length,
			closed: a.filter((e) => e.closed).length,
			contacts: o.length,
			possessions: s.length,
			chains: c.length
		}
	};
}
// src/state/analysis-normalize-runtime.ts
var Ct = /* @__PURE__ */ new WeakMap();
function wt(e) {
	let t = Ct.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = () => {
		try {
			let t = e.performance?.now?.();
			return Number.isFinite(t) ? t : Date.now();
		} catch {
			return Date.now();
		}
	}, l = Object.freeze({
		VERSION: "20.5.24",
		readOnly: !0,
		normalize(e) {
			let t = c();
			try {
				return St(e);
			} catch (e) {
				throw r++, e;
			} finally {
				let e = c() - t;
				a = Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0, n++, o += (a - o) / n, s = Math.max(s, a), a > 16 && i++;
			}
		},
		diagnostics: () => Object.freeze({
			readOnly: !0,
			normalizations: n,
			failures: r,
			slowNormalizations: i,
			lastMs: a,
			averageMs: Math.round(o * 100) / 100,
			maxMs: s,
			budgetMs: 16
		})
	});
	return Ct.set(e, l), e.VC_ANALYSIS_NORMALIZE_20524 = l, l;
}
// src/state/analysis-index.ts
var Tt = /* @__PURE__ */ new WeakMap(), Et = 0, Dt = 0, Ot = 0, kt = 0, At = 0, jt = 0, Mt = 0, Nt = 0, Pt = 0, Ft = 4e4;
function It(e) {
	let t = /* @__PURE__ */ new Map(), n = !0;
	for (let [r, i] of e.rallies.entries()) t.has(i.key) && (n = !1), t.set(i.key, r);
	let r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), p = [], m = 0, h = (e, t, n) => {
		if (!t) return;
		let r = e.get(t);
		r ? r.push(n) : e.set(t, [n]), m++;
	}, g = (e, r) => {
		let i = -1;
		for (let a of e) {
			let e = t.get(a.rallyKey);
			e === void 0 || e < i ? n = !1 : i = e;
			let o = r.get(a.rallyKey);
			o ? o.push(a) : r.set(a.rallyKey, [a]);
		}
	};
	g(e.contacts, r), g(e.possessions, i), g(e.chains, a);
	for (let t of e.contacts) h(o, t.possessionKey, t), h(s, t.team, t), h(c, t.skill, t), h(l, t.evaluation, t), h(u, t.player?.toLocaleLowerCase("es"), t), h(d, t.fields.startZone?.code, t), h(f, t.fields.endZone?.code, t), t.video && (p.push(t), m++);
	m += e.contacts.length + e.possessions.length + e.chains.length;
	let _ = m * 8;
	return Mt = _, Nt = Math.max(Nt, _), Et++, n || kt++, {
		contactsRef: e.contacts,
		ralliesRef: e.rallies,
		possessionsRef: e.possessions,
		chainsRef: e.chains,
		lengths: [
			e.rallies.length,
			e.contacts.length,
			e.possessions.length,
			e.chains.length
		],
		canonical: n,
		contacts: r,
		possessions: i,
		chains: a,
		contactsByPossession: o,
		byTeam: s,
		bySkill: c,
		byEvaluation: l,
		byPlayer: u,
		byStartZone: d,
		byEndZone: f,
		videoContacts: p,
		estimatedReferenceBytes: _
	};
}
function Lt(e) {
	let t = Tt.get(e);
	if (t && t.contactsRef === e.contacts && t.ralliesRef === e.rallies && t.possessionsRef === e.possessions && t.chainsRef === e.chains && t.lengths[0] === e.rallies.length && t.lengths[1] === e.contacts.length && t.lengths[2] === e.possessions.length && t.lengths[3] === e.chains.length) return Dt++, t;
	t && (Ot++, Tt.delete(e));
	let n = It(e);
	return Tt.set(e, n), n;
}
function Rt(e, t) {
	let n = [];
	for (let r of e) {
		let e = t.get(r.key);
		if (e) for (let t of e) n.push(t);
	}
	return n;
}
function zt(e, t) {
	if (e.rallies.length < 40 || t.length * 2 > e.rallies.length) return null;
	if (e.contacts.length > 4e4) return Pt++, null;
	let n = Lt(e);
	return n.canonical ? {
		contacts: Rt(t, n.contacts),
		possessions: Rt(t, n.possessions),
		chains: Rt(t, n.chains)
	} : null;
}
function Bt(e, t, n) {
	if (e.contacts.length < 80 || e.contacts.length > 4e4) return e.contacts.length > 4e4 && Pt++, null;
	if (!t.team && !t.skill && !t.evaluation && !t.player && !t.startZone && !t.endZone && !t.video) return null;
	let r = Lt(e);
	if (!r.canonical) return null;
	let i = [
		...t.team ? [r.byTeam.get(t.team) || []] : [],
		...t.skill ? [r.bySkill.get(t.skill) || []] : [],
		...t.evaluation ? [r.byEvaluation.get(t.evaluation) || []] : [],
		...t.player ? [r.byPlayer.get(t.player) || []] : [],
		...t.startZone ? [r.byStartZone.get(t.startZone) || []] : [],
		...t.endZone ? [r.byEndZone.get(t.endZone) || []] : [],
		...t.video ? [r.videoContacts] : []
	], a = null;
	for (let e of i) e.length < n && (!a || e.length < a.length) && (a = e);
	return a && (At++, jt += n - a.length), a;
}
function Vt(e) {
	Tt.delete(e) && Ot++;
}
function Ht() {
	return Object.freeze({
		readOnly: !0,
		builds: Et,
		hits: Dt,
		invalidations: Ot,
		unsupported: kt,
		dimensionUses: At,
		avoidedContactScans: jt,
		lastEstimatedReferenceBytes: Mt,
		peakEstimatedReferenceBytes: Nt,
		maxIndexedContacts: Ft,
		skippedMemoryLimit: Pt
	});
}
// src/state/analysis-operations.ts
var Ut = (e) => String(e ?? "").trim(), Wt = (e) => e != null && Ut(e) !== "", Gt = (e) => e === "ours" || e === "opponent" ? e : null, Kt = (e) => Array.isArray(e) ? e : [], qt = (e, t) => t ? Math.round(1e3 * e / t) / 10 : null;
function Jt(e, t = {}) {
	let n = Gt(t.team), r = Wt(t.set) ? Number(t.set) : null, i = Wt(t.rotation) ? Number(t.rotation) : null, a = Ut(t.phase).toUpperCase(), o = Ut(t.skill).toUpperCase(), s = Ut(t.evaluation), c = Ut(t.player).toLocaleLowerCase("es"), l = bt(t.startZone), u = bt(t.endZone), d = Ut(t.setter).toLocaleLowerCase("es"), f = e.rallies.filter((e) => e.closed && (!r || e.set === r) && (!i || (n ? (n === "ours" ? e.ownRotation : e.rivalRotation) === i : !1)) && (!a || !!e.serving && (n ? a === "K1" ? e.serving !== n : a === "K2" && e.serving === n : !1))), p = zt(e, f), m = new Set(f.map((e) => e.key)), h = !!(o || s || c || l || u || t.video === !0), g = (Bt(e, {
		team: n,
		skill: o,
		evaluation: s,
		player: c,
		startZone: l?.code,
		endZone: u?.code,
		video: t.video === !0
	}, p?.contacts.length ?? e.contacts.length) || p?.contacts || e.contacts).filter((e) => m.has(e.rallyKey) && (!n || e.team === n) && (!o || e.skill === o) && (!s || e.evaluation === s) && (!c || e.player?.toLocaleLowerCase("es") === c) && (!l || e.fields.startZone?.code === l.code) && (!u || e.fields.endZone?.code === u.code) && (t.video !== !0 || e.video)), _ = (p?.chains || e.chains).filter((e) => m.has(e.rallyKey) && (!n || e.team === n) && (!d || e.setter.player?.toLocaleLowerCase("es") === d)), v = d ? new Set(_.map((e) => e.possessionKey)) : null, y = v ? g.filter((e) => v.has(e.possessionKey)) : g, b = new Set(h ? y.map((e) => e.rallyKey) : d ? _.map((e) => e.rallyKey) : f.map((e) => e.key)), x = f.filter((e) => b.has(e.key)), S = new Set(x.map((e) => e.key));
	return {
		rallies: x,
		contacts: y.filter((e) => S.has(e.rallyKey)),
		possessions: (p?.possessions || e.possessions).filter((e) => S.has(e.rallyKey) && (!n || e.team === n) && (!v || v.has(e.key))),
		chains: _.filter((e) => S.has(e.rallyKey)),
		target: n,
		filters: t
	};
}
function Yt(e, t = "A") {
	let n = Kt(e).filter((e) => e.skill === t), r = n.filter((e) => e.evaluation), i = r.filter((e) => e.evaluation === "#").length, a = r.filter((e) => e.evaluation === "=").length, o = r.filter((e) => e.evaluation === "/").length;
	return {
		recorded: n.length,
		rated: r.length,
		missing: n.length - r.length,
		kills: i,
		errors: a,
		blocked: o,
		killPct: qt(i, r.length),
		efficiency: t === "A" ? qt(i - a - o, r.length) : null
	};
}
function Xt(e, t) {
	let n = Gt(t);
	if (!n) return null;
	let r = Kt(e).filter((e) => e.closed), i = r.filter((e) => e.serving && e.serving !== n), a = r.filter((e) => e.serving === n), o = (e) => {
		let t = e.filter((e) => e.winner === n).length;
		return {
			n: e.length,
			won: t,
			pct: qt(t, e.length)
		};
	};
	return {
		closed: r.length,
		unknownServe: r.filter((e) => !e.serving).length,
		k1: o(i),
		k2: o(a)
	};
}
function Zt(e) {
	let t = e.contacts, n = [];
	for (let e of [
		"S",
		"R",
		"E",
		"A",
		"B",
		"D"
	]) {
		let r = t.filter((t) => t.skill === e), i = r.length, a = {
			team: r.filter((e) => e.team).length,
			player: r.filter((e) => e.player).length,
			evaluation: r.filter((e) => e.evaluation).length,
			zone: r.filter((t) => t.fields.contactZone || t.fields.startZone || t.fields.endZone || e === "E" && t.fields.setTarget).length,
			video: r.filter((e) => e.video).length
		};
		e === "E" && (a.tempo = r.filter((e) => e.fields.tempo).length, a.target = r.filter((e) => e.fields.setTarget).length), e === "A" && (a.direction = r.filter((e) => e.fields.direction).length, a.attackTempo = r.filter((e) => e.fields.attackTempo).length), n.push({
			skill: e,
			n: i,
			properties: a
		});
	}
	return {
		bySkill: n,
		missingIDs: e.contacts.filter((e) => !e.nativeId).length,
		unknownTeams: e.contacts.filter((e) => !e.team).length,
		invalidValues: e.issues.filter((e) => [
			"invalid-zone",
			"unknown-evaluation",
			"unknown-skill",
			"duplicate-action",
			"duplicate-rally",
			"duplicate-set"
		].includes(e.type)).length
	};
}
function Qt(e, t, n) {
	let r = Gt(n), i = Xt(e.rallies, r), a = t && typeof t == "object" && "points" in t ? t.points : void 0;
	if (!i || !a) return null;
	let o = a.k1?.n, s = a.k2?.n;
	return {
		oldK1: o,
		newK1: i.k1.n,
		oldK2: s,
		newK2: i.k2.n,
		agrees: o === i.k1.n && s === i.k2.n,
		note: "La comparación es de denominadores, no sustituye los cálculos oficiales."
	};
}
// src/state/analysis-operations-runtime.ts
var $t = /* @__PURE__ */ new WeakMap();
function en(e) {
	let t = $t.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = 0, l = 0, u = 0, d = 0, f = 0, p = () => {
		try {
			let t = e.performance?.now?.();
			return Number.isFinite(t) ? t : Date.now();
		} catch {
			return Date.now();
		}
	}, m = (e, t) => {
		let m = p();
		try {
			return t();
		} catch (e) {
			throw c++, e;
		} finally {
			let t = p() - m;
			u = Number.isFinite(t) && t >= 0 ? Math.round(t * 100) / 100 : 0, n++, d += (u - d) / n, f = Math.max(f, u), u > 16 && l++, e === "filter" ? r++ : e === "evaluate" ? i++ : e === "points" ? a++ : e === "coverage" ? o++ : s++;
		}
	}, h = Object.freeze({
		VERSION: "20.5.25",
		readOnly: !0,
		filter: (e, t = {}) => m("filter", () => Jt(e, t)),
		evaluate: (e, t = "A") => m("evaluate", () => Yt(e, t)),
		points: (e, t) => m("points", () => Xt(e, t)),
		coverage: (e) => m("coverage", () => Zt(e)),
		reconcile: (e, t, n) => m("reconcile", () => Qt(e, t, n)),
		diagnostics: () => Object.freeze({
			readOnly: !0,
			operations: n,
			filters: r,
			evaluations: i,
			points: a,
			coverage: o,
			reconciliations: s,
			failures: c,
			slowOperations: l,
			lastMs: u,
			averageMs: Math.round(d * 100) / 100,
			maxMs: f,
			budgetMs: 16
		})
	});
	return $t.set(e, h), e.VC_ANALYSIS_OPERATIONS_20525 = h, h;
}
// src/state/analysis-export.ts
var tn = (e) => String(e ?? "").trim();
function nn(e) {
	let t = tn(e);
	return /^[\s\u0000-\u001f]*[=+\-@]/.test(t) && !/^[-+]?\d+(?:[.,]\d+)?$/.test(t.trim()) && (t = "'" + t), "\"" + t.replace(/"/g, "\"\"") + "\"";
}
function rn(e) {
	let t = [
		"Partido",
		"Set",
		"Rally",
		"ID rally estable",
		"Posesión",
		"Acción",
		"ID acción estable",
		"Equipo",
		"Fundamento",
		"Jugador",
		"Evaluación",
		"Zona origen",
		"Zona destino",
		"Zona contacto",
		"Destino E",
		"Tempo E",
		"Combinación",
		"Referencia vídeo"
	], n = new Map(e.rallies.map((e) => [e.key, e]));
	return "﻿" + [t, ...e.contacts.map((t) => {
		let r = n.get(t.rallyKey);
		return [
			e.matchId,
			t.set,
			t.rallyIndex,
			r?.nativeId || "",
			t.possessionKey || "",
			t.actionIndex + 1,
			t.nativeId || "",
			t.team || "",
			t.skill || t.skillRaw,
			t.player || "",
			t.evaluation || "",
			t.fields.startZone?.code || "",
			t.fields.endZone?.code || "",
			t.fields.contactZone?.code || "",
			t.fields.setTarget?.code || "",
			t.fields.tempo,
			t.fields.combo,
			t.video ? "Sí" : "No"
		];
	})].map((e) => e.map(nn).join(";")).join("\r\n");
}
// src/state/analysis-export-runtime.ts
var an = /* @__PURE__ */ new WeakMap();
function on(e) {
	let t = an.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = () => {
		try {
			let t = e.performance?.now?.();
			return Number.isFinite(t) ? t : Date.now();
		} catch {
			return Date.now();
		}
	}, l = Object.freeze({
		VERSION: "20.5.26",
		readOnly: !0,
		toCSV(e) {
			let t = c();
			try {
				return rn(e);
			} catch (e) {
				throw r++, e;
			} finally {
				let e = c() - t;
				i = Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0, n++, a += (i - a) / n, o = Math.max(o, i), i > 16 && s++;
			}
		},
		diagnostics: () => Object.freeze({
			readOnly: !0,
			exports: n,
			failures: r,
			lastMs: i,
			averageMs: Math.round(a * 100) / 100,
			maxMs: o,
			slowExports: s,
			budgetMs: 16
		}),
		indexDiagnostics: Ht
	});
	return an.set(e, l), e.VC_ANALYSIS_CSV_20526 = l, l;
}
// src/state/analysis-view.ts
var sn = (e) => String(e ?? "").trim(), G = (e) => sn(e).replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]);
function cn(e) {
	let { data: t, selection: n, coverage: r, attack: i, comparison: a } = e, o = r.bySkill.map((e) => `<tr><td><b>${G(e.skill)}</b></td><td>${e.n}</td><td>${e.properties.team}/${e.n}</td><td>${e.properties.player}/${e.n}</td><td>${e.properties.evaluation}/${e.n}</td><td>${e.properties.zone}/${e.n}</td><td>${e.properties.video}/${e.n}</td></tr>`).join(""), s = n.chains.slice(-45).reverse().map((e) => `<tr><td>${G(e.setter.set)} · ${G(e.setter.rallyIndex)}</td><td>${G(e.setter.player || "—")}</td><td>${G(e.reception?.evaluation || "—")}</td><td>${G(e.target?.code || "—")}</td><td>${G(e.tempo || "—")}</td><td>${G(e.attack?.player || "Sin ataque")}</td><td>${G(e.attack?.evaluation || "—")}</td></tr>`).join("");
	return {
		left: `<div class="vc1938-audit"><h3>Professional Data Engine · Contactos</h3><p>Modelo común de solo lectura. Los contactos sin equipo o valoración se mantienen como desconocidos, sin asignaciones automáticas.</p><div class="vc1938-filters"><label>Fundamento<select data-vc1938-filter="skill"><option value="">Todos</option>${[
			"S",
			"R",
			"E",
			"A",
			"B",
			"D",
			"F",
			"C"
		].map((e) => `<option value="${e}">${e}</option>`).join("")}</select></label><label>Valoración<select data-vc1938-filter="evaluation"><option value="">Todas</option>${[
			"#",
			"+",
			"!",
			"-",
			"/",
			"="
		].map((e) => `<option>${G(e)}</option>`).join("")}</select></label><button type="button" data-vc1938-export>Exportar selección CSV</button></div><div class="vc1938-metrics"><span><strong>${n.rallies.length}</strong>rallies filtrados</span><span><strong>${n.contacts.length}</strong>contactos filtrados</span><span><strong>${n.possessions.length}</strong>posesiones</span><span><strong>${n.chains.length}</strong>colocaciones</span></div><div class="vc1938-scroll"><table><thead><tr><th>Fund.</th><th>Total</th><th>Equipo</th><th>Jugador</th><th>Eval.</th><th>Zona</th><th>Vídeo</th></tr></thead><tbody>${o}</tbody></table></div><small>Los denominadores de cobertura son los contactos de cada fundamento en todo el scouting, antes de filtros.</small></div>`,
		center: `<div class="vc1938-audit"><h3>Posesión → colocación → ataque</h3><p>Solo se emparejan contactos consecutivos del mismo equipo; un contacto rival o sin equipo separa posesiones.</p><div class="vc1938-scroll"><table><thead><tr><th>Set / rally</th><th>Colocador</th><th>Recep.</th><th>Destino</th><th>Tempo</th><th>Atacante</th><th>Eval. A</th></tr></thead><tbody>${s || "<tr><td colspan=\"7\">No hay colocaciones en esta selección.</td></tr>"}</tbody></table></div><div class="vc1938-note">Ataques evaluados: ${i.rated}/${i.recorded}; EFF ataque: ${i.efficiency == null ? "sin muestra" : i.efficiency + " %"}. ${a ? a.agrees ? "K1/K2 coincide en número de oportunidades." : "Revisar diferencias de denominadores K1/K2 con el motor anterior." : "Sin comparación disponible."}</div></div>`,
		notice: `${t.count.rallies} rallies totales · ${t.count.closed} cerrados · ${r.unknownTeams} contactos sin equipo · ${r.missingIDs} contactos sin ID · ${r.invalidValues} incidencias de integridad · ${t.issues.length} observaciones`,
		badges: [
			["Rallies", t.count.rallies],
			["Contactos", t.count.contacts],
			["Posesiones", t.count.possessions],
			["Colocaciones", t.count.chains],
			["Rallies abiertos", t.count.rallies - t.count.closed]
		]
	};
}
// src/state/analysis-view-runtime.ts
var ln = /* @__PURE__ */ new WeakMap();
function un(e) {
	let t = ln.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = () => {
		let t = e.performance?.now?.();
		return Number.isFinite(t) ? t : Date.now();
	}, l = Object.freeze({
		VERSION: "20.5.29",
		readOnly: !0,
		renderDataEngine(e) {
			let t = c();
			try {
				return cn(e);
			} catch (e) {
				throw r++, e;
			} finally {
				let e = c() - t;
				a = Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0, n++, o += (a - o) / n, s = Math.max(s, a), a > 16 && i++;
			}
		},
		diagnostics: () => Object.freeze({
			readOnly: !0,
			renders: n,
			failures: r,
			slowRenders: i,
			lastMs: a,
			averageMs: Math.round(o * 100) / 100,
			maxMs: s,
			budgetMs: 16
		})
	});
	return ln.set(e, l), e.VC_ANALYSIS_VIEW_20529 = l, l;
}
// src/state/rally-search-view.ts
var dn = (e) => String(e ?? "").trim(), K = (e) => dn(e).replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), fn = (e, t = e) => `<option value="${K(e)}">${K(t)}</option>`, pn = {
	S: "Saque",
	R: "Recepción",
	E: "Colocación",
	A: "Ataque",
	B: "Bloqueo",
	D: "Defensa",
	F: "Freeball",
	C: "Control"
}, mn = {
	skill: [["", "Todos los fundamentos"], ...Object.entries(pn)],
	evaluation: [["", "Todas las valoraciones"], ...[
		"#",
		"+",
		"!",
		"-",
		"/",
		"="
	].map((e) => [e, e])],
	ownRotation: [["", "Todas"], ...[
		1,
		2,
		3,
		4,
		5,
		6
	].map((e) => [String(e), "R" + e])],
	rivalRotation: [["", "Todas"], ...[
		1,
		2,
		3,
		4,
		5,
		6
	].map((e) => [String(e), "R" + e])],
	reception: [["", "Cualquier recepción"], ...[
		"#",
		"+",
		"!",
		"-",
		"/",
		"="
	].map((e) => [e, e])],
	outcome: [
		["", "Todos"],
		["ours", "Punto nuestro"],
		["opponent", "Punto rival"]
	],
	video: [
		["", "Todos"],
		["yes", "Con marca de vídeo"],
		["no", "Sin marca de vídeo"]
	],
	status: [
		["closed", "Solo cerrados"],
		["all", "Cerrados y abiertos"],
		["open", "Solo abiertos"]
	]
};
function hn(e) {
	let t = (e) => [...new Set(e.map(dn).filter(Boolean))].sort((e, t) => e.localeCompare(t, "es", { numeric: !0 })).slice(0, 250), n = Array.isArray(e?.contacts) ? e.contacts : [], r = Array.isArray(e?.chains) ? e.chains : [];
	return {
		players: t(n.map((e) => e.player)),
		setters: t(r.map((e) => e.setter?.player)),
		attackers: t(r.map((e) => e.attack?.player)),
		tempos: t(r.map((e) => e.tempo || e.attack?.fields?.attackTempo)),
		combos: t(r.map((e) => e.combo)),
		startZones: t(n.map((e) => e.fields?.startZone?.code)),
		endZones: t(n.map((e) => e.fields?.endZone?.code))
	};
}
var q = (e, t, n) => `<label>${K(e)}<select data-vc1939-filter="${t}">${n.map(([e, t]) => fn(e, t)).join("")}</select></label>`;
function gn(e, t, n = {}) {
	let r = hn(e), i = (e) => [["", "Todos"], ...e.map((e) => [e, e])], a = `<div class="vc1939-search" aria-label="Buscar rallies con filtros cruzados"><div class="vc1939-intro"><strong>RALLY SEARCH PRO</strong><small>Todos los criterios se combinan · un contacto no hereda la valoración de otro</small></div>
  <div class="vc1939-grid vc1939-basic"><label>Código / texto<input data-vc1939-filter="code" maxlength="100" placeholder="Ej.: A4#, Z4 o código de scouting"></label>
  ${q("Fundamento", "skill", mn.skill)}${q("Jugador", "player", i(r.players))}${q("Valoración", "evaluation", mn.evaluation)}</div>
  <details class="vc1939-advanced"><summary>Más criterios · rotaciones, colocador y secuencias</summary><div class="vc1939-grid">
  ${q("Rotación propia", "ownRotation", mn.ownRotation)}${q("Rotación rival", "rivalRotation", mn.rivalRotation)}
  ${q("Recepción anterior", "reception", mn.reception)}${q("Colocador", "setter", i(r.setters))}
  ${q("Atacante tras colocación", "attacker", i(r.attackers))}${q("Tempo", "tempo", i(r.tempos))}
  ${q("Combinación", "combo", i(r.combos))}${q("Origen", "startZone", i(r.startZones))}
  ${q("Destino", "endZone", i(r.endZones))}${q("Ganador del rally", "outcome", mn.outcome)}
  ${q("Marca temporal", "video", mn.video)}${q("Estado del rally", "status", mn.status)}</div></details>
  <div class="vc1939-actions"><button type="button" data-vc1939-clear>Limpiar búsqueda</button><button type="button" data-vc1939-export>Exportar CSV</button></div>
  <div class="vc1939-presets"><select data-vc1939-preset aria-label="Búsquedas guardadas"><option value="">Búsquedas guardadas</option></select><button type="button" data-vc1939-save>Guardar</button><button type="button" data-vc1939-load>Aplicar</button><button type="button" data-vc1939-delete>Eliminar</button></div>
  <p class="vc1939-context-note">Se aplican también los filtros superiores de scouting, equipo, set, rotación y K1/K2. Para búsquedas por secuencia, colocador, recepción y ataque deben pertenecer a una misma posesión.</p></div>`, o = t.statistics, s = `<div class="vc1939-metrics"><div><strong>${o.rallies}</strong><span>Rallies</span></div><div><strong>${o.contacts}</strong><span>Contactos</span></div><div><strong>${o.chains}</strong><span>Colocaciones</span></div><div><strong>${o.videoContacts}</strong><span>Marcas vídeo</span></div></div>`, c = o.bySkill.map(([e, t]) => `<tr><td>${K(pn[e] || e)}</td><td>${t}</td><td>${o.contacts ? Math.round(t / o.contacts * 1e3) / 10 : 0} %</td></tr>`).join(""), l = o.byPlayer.slice(0, 10).map(([e, t]) => `<tr><td>${K(e)}</td><td>${t}</td></tr>`).join(""), u = `<div class="vc1939-left"><h3>Buscador de rallies</h3>${a}${s}<div class="vc1939-scroll"><table><thead><tr><th>Fundamento</th><th>Contactos</th><th>Uso</th></tr></thead><tbody>${c || "<tr><td colspan=\"3\">Sin acciones con esta selección.</td></tr>"}</tbody></table></div></div>`, d = t.chains.slice(0, 50).map((e) => `<tr><td>S${e.setter?.set} · R${e.setter?.rallyIndex}</td><td>${K(e.reception?.evaluation || "—")}</td><td>${K(e.setter?.player || "—")}</td><td>${K(e.tempo || "—")}</td><td>${K(e.attack?.player || "—")}</td><td>${K(e.attack?.evaluation || "—")}</td></tr>`).join("");
	return {
		left: u,
		center: `<div class="vc1939-center-body"><h3>Resultados y secuencias</h3><p class="vc1939-summary">Ataques valorados: ${o.attackRated} · Eficiencia: ${o.efficiency == null ? "Sin muestra" : o.efficiency.toLocaleString("es-ES") + " %"} · Sin valoración: ${o.missingEvaluation} contactos.</p><div class="vc1939-scroll"><table><thead><tr><th>Jugador</th><th>Acciones</th></tr></thead><tbody>${l || "<tr><td colspan=\"2\">Sin jugadores codificados.</td></tr>"}</tbody></table></div><h4>Recepción → Colocación → Ataque</h4><div class="vc1939-scroll"><table><thead><tr><th>Set/rally</th><th>Recep.</th><th>Colocador</th><th>Tempo</th><th>Atacante</th><th>Eval. A</th></tr></thead><tbody>${d || "<tr><td colspan=\"6\">No hay secuencias completas con estos filtros.</td></tr>"}</tbody></table></div></div>`
	};
}
// src/state/rally-search-view-runtime.ts
var _n = /* @__PURE__ */ new WeakMap();
function vn(e) {
	let t = _n.get(e);
	if (t) return t;
	let n = 0, r = 0, i = 0, a = 0, o = 0, s = 0, c = () => {
		try {
			let t = e.performance?.now?.();
			return Number.isFinite(t) ? t : Date.now();
		} catch {
			return Date.now();
		}
	}, l = Object.freeze({
		VERSION: "20.5.30",
		readOnly: !0,
		render(e, t, l = {}) {
			let u = c();
			try {
				return gn(e, t, l);
			} catch (e) {
				throw r++, e;
			} finally {
				let e = c() - u;
				a = Number.isFinite(e) && e >= 0 ? Math.round(e * 100) / 100 : 0, n++, o += (a - o) / n, s = Math.max(s, a), a > 16 && i++;
			}
		},
		diagnostics: () => Object.freeze({
			readOnly: !0,
			renders: n,
			failures: r,
			slowRenders: i,
			lastMs: a,
			averageMs: Math.round(o * 100) / 100,
			maxMs: s,
			budgetMs: 16
		})
	});
	return _n.set(e, l), e.VC_RALLY_VIEW_20530 = l, l;
}
// src/state/rally-search-controls.ts
var yn = "vc1939:search-presets:1", bn = (e) => String(e ?? "").trim();
function xn(e) {
	try {
		let t = JSON.parse(e?.getItem("vc1939:search-presets:1") || "[]");
		return Array.isArray(t) ? t.filter((e) => e && typeof e.name == "string" && e.name.length <= 40 && e.filters && typeof e.filters == "object").slice(-15).map((e) => ({
			name: e.name,
			filters: ut(e.filters)
		})) : [];
	} catch {
		return [];
	}
}
var Sn = /* @__PURE__ */ new WeakMap();
function Cn(e) {
	let t = Sn.get(e);
	if (t) return t;
	let n = e, r = /* @__PURE__ */ new WeakSet(), i = 0, a = 0, o = 0, s = 0, c = 0, l = 0, u = 0, d = Object.freeze({
		VERSION: "20.5.31",
		nativeReadOnly: !0,
		readPresets: xn,
		bind(t, d) {
			if (!t || typeof t.addEventListener != "function" || typeof t.removeEventListener != "function" || typeof d?.refresh != "function" || typeof d?.toCSV != "function") return !1;
			if (r.has(t)) return t.dataset.vc1939Bound = "yes", !0;
			if (t.dataset.vc1939Bound) return !1;
			let f = (n) => {
				e.clearTimeout(t._vc1939Timer), t._vc1939Timer = e.setTimeout(() => {
					t._vc1939?.ctx && d.refresh();
				}, n);
			}, p = [
				["change", (e) => {
					let n = e.target;
					if (n?.matches?.("select[data-vc1939-filter]")) {
						let e = t._vc1939;
						if (!e) return;
						let r = n.dataset.vc1939Filter;
						if (!r) return;
						e.filters[r] = n.value ?? "", a++, f(0);
					}
					n?.matches?.("[data-vc1939-preset]") && t._vc1939 && (t._vc1939.preset = n.value);
				}],
				["input", (e) => {
					let n = e.target;
					if (!n?.matches?.("input[data-vc1939-filter]")) return;
					let r = t._vc1939;
					if (!r) return;
					let i = n.dataset.vc1939Filter;
					i && (r.filters[i] = n.value ?? "", a++, f(350));
				}],
				["click", (r) => {
					let i = r.target?.closest?.("button");
					if (!i) return;
					let f = t._vc1939;
					if (f?.ctx) {
						if (i.hasAttribute("data-vc1939-clear")) f.filters = { status: "closed" }, a++, d.refresh();
						else if (i.hasAttribute("data-vc1939-export")) try {
							let r = d.toCSV(f.result), i = new n.Blob([r], { type: "text/csv;charset=utf-8" }), a = n.URL.createObjectURL(i), s = t.ownerDocument.createElement("a");
							s.href = a, s.download = "volley-coach-rally-search-" + f.matchId.replace(/[^a-zA-Z0-9_-]/g, "_") + ".csv", t.ownerDocument.body.append(s), s.click(), s.remove(), e.setTimeout(() => n.URL.revokeObjectURL(a), 1e3), o++;
						} catch {
							u++;
						}
						else if (i.hasAttribute("data-vc1939-save")) {
							let t = e.prompt?.("Nombre de la búsqueda (máximo 40 caracteres)");
							if (!bn(t)) return;
							try {
								let n = e.localStorage, r = bn(t).slice(0, 40), i = xn(n).filter((e) => e.name !== r);
								i.push({
									name: r,
									filters: ut(f.filters)
								}), n?.setItem(yn, JSON.stringify(i.slice(-15))), f.preset = r, s++, d.refresh();
							} catch {
								u++;
							}
						} else if (i.hasAttribute("data-vc1939-load")) {
							let t = xn(e.localStorage).find((e) => e.name === f.preset);
							t && (f.filters = { ...t.filters }, c++, d.refresh());
						} else if (i.hasAttribute("data-vc1939-delete")) try {
							e.localStorage?.setItem(yn, JSON.stringify(xn(e.localStorage).filter((e) => e.name !== f.preset))), f.preset = "", l++, d.refresh();
						} catch {
							u++;
						}
					}
				}]
			], m = [];
			try {
				for (let [e, n] of p) t.addEventListener(e, n), m.push([e, n]);
				return t.dataset.vc1939Bound = "yes", r.add(t), i++, !0;
			} catch {
				for (let [e, n] of m) t.removeEventListener?.(e, n);
				return u++, !1;
			}
		},
		diagnostics: () => Object.freeze({
			nativeReadOnly: !0,
			bindings: i,
			filters: a,
			exports: o,
			saved: s,
			loaded: c,
			deleted: l,
			failures: u
		})
	});
	return Sn.set(e, d), e.VC_RALLY_CONTROLS_20531 = d, d;
}
// src/state/scouting-speed-draft.ts
var wn = [
	"S",
	"R",
	"E",
	"A",
	"B",
	"D",
	"F",
	"C"
], Tn = [
	"#",
	"+",
	"!",
	"-",
	"/",
	"="
], En = /^(R?)(\d{1,3})([SREABDFC])?([#+!\-/=])?(.*)$/, Dn = /^[.:~^@|*%&?$]/, On = (e) => String(e ?? ""), kn = (e) => On(e).trim().toUpperCase().replace(/\s+/g, "");
function An(e) {
	let t = kn(e), n = t.match(En);
	return !n || n[5] && !Dn.test(n[5]) ? null : {
		code: t,
		side: n[1],
		number: n[2],
		skill: n[3],
		rating: n[4],
		tail: n[5]
	};
}
function jn(e) {
	let t = On(e?.number || "").trim();
	return !/^\d{1,3}$/.test(t) || e?.team !== "ours" && e?.team !== "opponent" ? null : (e.team === "opponent" ? "R" : "") + t;
}
function Mn(e, t, n) {
	if (!wn.some((e) => e === t)) return null;
	let r = kn(e);
	if (!r) {
		let e = jn(n);
		return e ? e + t : null;
	}
	let i = An(r);
	return i ? i.side + i.number + t + (i.rating || "") + i.tail : null;
}
function Nn(e, t) {
	if (!Tn.some((e) => e === t)) return null;
	let n = An(e);
	return !n || !n.skill ? null : n.side + n.number + n.skill + t + n.tail;
}
function Pn(e, t = 1) {
	let n = An(e);
	if (!n || !n.skill) return null;
	let r = Tn[(Tn.findIndex((e) => e === n.rating) + (t > 0 ? 1 : Tn.length - 1) + Tn.length) % Tn.length];
	return Nn(e, r);
}
function Fn(e, t = 8) {
	if (!e) return [];
	let n = [], r = (e) => {
		for (let r = (Array.isArray(e) ? e.length : 0) - 1; r >= 0 && n.length < t; r--) {
			let t = kn(e?.[r]?.code);
			t.length <= 140 && An(t)?.skill && !n.includes(t) && n.push(t);
		}
	};
	r(e.liveRally?.actions);
	let i = Array.isArray(e.sets) ? e.sets : [];
	for (let e = i.length - 1; e >= 0 && n.length < t; e--) {
		let a = Array.isArray(i[e]?.rallies) ? i[e].rallies : [];
		for (let e = a.length - 1; e >= 0 && n.length < t; e--) r(a[e]?.actions);
	}
	return n;
}
// src/state/scouting-sequence-check.ts
var In = 512, Ln = 32, Rn = /* @__PURE__ */ new Set([
	"S",
	"A",
	"B"
]);
function zn(e, t) {
	return Rn.has(e) && t === "#" || (e === "S" || e === "A") && t === "=";
}
function Bn(e, t, n, r) {
	return Object.freeze({
		status: e,
		contacts: Object.freeze(t.map((e) => Object.freeze({ ...e }))),
		issues: Object.freeze(n.map((e) => Object.freeze({ ...e }))),
		counts: Object.freeze({
			contacts: t.length,
			warnings: n.filter((e) => e.severity === "warning").length,
			errors: n.filter((e) => e.severity === "error").length
		}),
		advice: r
	});
}
function Vn(e) {
	let t = String(e ?? "").trim().toUpperCase();
	if (!t) return Bn("empty", [], [], "Escribe una secuencia para comprobar su estructura.");
	if (t.length > 512) return Bn("invalid", [], [{
		position: 0,
		severity: "error",
		reason: "Secuencia demasiado larga (máximo 512 caracteres)."
	}], "Reduce la secuencia; no se ha registrado ninguna acción.");
	let n = t.split(/\s+/);
	if (n.length > 32) return Bn("invalid", [], [{
		position: 0,
		severity: "error",
		reason: "Demasiados contactos (máximo 32)."
	}], "Divide la secuencia; no se ha registrado ninguna acción.");
	let r = [], i = [], a = (e, t) => i.push({
		position: e,
		severity: "warning",
		reason: t
	}), o = (e, t) => i.push({
		position: e,
		severity: "error",
		reason: t
	}), s = null;
	for (let [e, t] of n.entries()) {
		let n = e + 1, i = t[0], c = i === "." || i === "R" ? "opponent" : "ours", l = i === "*" ? t.slice(1) : i === "." ? "R" + t.slice(1) : t, u = An(l);
		if (!u || !u.skill) {
			o(n, `Código ${n}: falta dorsal/fundamento o el prefijo no es válido.`);
			continue;
		}
		let d = v(l), f = !!u.rating, p = d.state === "candidate" && f ? "ready" : "review", m = {
			position: n,
			team: c,
			number: u.number,
			skill: u.skill,
			rating: u.rating || null,
			nativePreview: l,
			status: p
		};
		r.push(m), d.state !== "candidate" && a(n, `Código ${n}: el sufijo necesita confirmación en el editor original.`), f || a(n, `Código ${n}: falta valoración explícita.`), s && (zn(s.skill, s.rating) && a(n, `Código ${n}: hay un contacto después de una valoración que parece cerrar el punto.`), s.team === m.team && s.number === m.number && s.skill !== "B" && a(n, `Código ${n}: posible doble contacto del mismo dorsal; revisa la jugada.`), s.skill === "S" && m.skill === "R" && s.team === m.team && a(n, `Código ${n}: el saque y la recepción se atribuyen al mismo equipo.`)), s = m;
	}
	let c = i.some((e) => e.severity === "error") ? "invalid" : i.length ? "review" : "ready";
	return Bn(c, r, i, c === "ready" ? "Estructura reconocida. Sin comprobar alineaciones, legalidad ni aceptación del registrador." : c === "review" ? "Hay avisos orientativos. Revisa los códigos antes de registrar el rally." : "Hay errores de sintaxis. Corrige la secuencia; no se ha registrado ninguna acción.");
}
// src/state/scouting-speed-draft-runtime.ts
var Hn = /* @__PURE__ */ new WeakMap();
function Un(e) {
	let t = Hn.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.32",
		inputOnly: !0,
		parseHead: An,
		applySkill: Mn,
		applyRating: Nn,
		cycleRating: Pn,
		recentCodes: Fn,
		inspectSequence: Vn
	});
	return Hn.set(e, n), e.VC_SCOUT_DRAFT_20532 ||= n, n;
}
// src/state/scouting-preflight.ts
var Wn = {
	S: "Saque",
	R: "Recepción",
	E: "Colocación",
	A: "Ataque",
	B: "Bloqueo",
	D: "Defensa",
	F: "Freeball",
	C: "Cobertura"
}, Gn = /* @__PURE__ */ new Set([
	"#",
	"+",
	"!",
	"-",
	"/",
	"="
]), Kn = /^(R?)(\d{1,3})([SREABDFC])?([#+!\-/=])?(.*)$/, qn = (e) => String(e ?? "").trim().toUpperCase().replace(/\s+/g, ""), Jn = (e) => String(e ?? "").slice(0, 180);
function Yn(e, t, n, r, i, a = !1) {
	let o = qn(e);
	if (!o) return {
		state: "idle",
		message: "Escribe un código: 7A# · 3R+ · R12S=.",
		code: o
	};
	if (o.length > 140) return {
		state: "error",
		message: "Código demasiado largo para previsualizar.",
		code: o
	};
	if (!t) return {
		state: "warning",
		message: "Abre un scouting activo.",
		code: o
	};
	if (n === "finished") return {
		state: "warning",
		message: "El scouting está finalizado. Reábrelo para editar.",
		code: o
	};
	let s = o.match(Kn);
	if (!s) return {
		state: "error",
		message: "Empieza por el dorsal (7A#) o R+dorsal rival (R7A#).",
		code: o
	};
	if (!s[3]) return {
		state: "draft",
		message: `Dorsal ${s[2]} reconocido · falta fundamento (S/R/E/A/B/D/F/C).`,
		code: o
	};
	let c = s[1] ? "Rival" : "Nuestro", l = Wn[s[3]], u = s[4], d = `${c} · #${s[2]} · ${l}${u ? " · " + u : ""}`;
	if (!r) return {
		state: "warning",
		message: `${d} · motor de validación no disponible.`,
		code: o
	};
	if (a) return {
		state: "warning",
		message: "No se pudo comprobar el borrador. El registro original sigue disponible.",
		code: o,
		summary: d
	};
	let f = i;
	if (!f || f.error || !f.action) return {
		state: "error",
		message: Jn(f?.error || "Código no reconocido por el motor de scouting."),
		code: o,
		summary: d
	};
	let p = f.action, m = [];
	p.startZone && m.push(`origen ${p.startZone}`), p.endZone && m.push(`destino ${p.endZone}`), p.tempo && m.push(`tempo ${p.tempo}`);
	let h = Gn.has(String(p.evaluation)) ? p.evaluation : u || "—";
	return {
		state: u ? "ok" : "caution",
		code: o,
		summary: `${c} · #${s[2]} · ${l} · ${h}`,
		message: u ? "Código aceptado por el motor. Pulsa Enter o Añadir para registrarlo." : "El motor acepta el código, pero falta una valoración explícita. Comprueba el resultado antes de añadir.",
		extras: m,
		playerKnown: !!p.playerId || !!p.playerLabel || !!p.playerNumberSnapshot,
		nativeShape: Object.freeze({
			team: p.team,
			skill: p.skill,
			evaluation: p.evaluation,
			playerNumberSnapshot: p.playerNumberSnapshot ?? "",
			startZone: p.startZone || "",
			endZone: p.endZone || ""
		})
	};
}
// src/state/scouting-preflight-runtime.ts
var Xn = /* @__PURE__ */ new WeakMap();
function Zn(e) {
	let t = Xn.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.34",
		previewOnly: !0,
		classify: Yn
	});
	return Xn.set(e, n), e.VC_SCOUT_PREFLIGHT_20534 ||= n, n;
}
// src/domain/scout-registration-guard.ts
function Qn(e) {
	return e.hasCode ? !e.hasMatch || e.matchFinished ? "No hay un scouting activo." : !e.hasSet || e.setFinished ? "El set está cerrado." : null : "Código vacío.";
}
// src/domain/scout-registration-guard-runtime.ts
var $n = /* @__PURE__ */ new WeakMap();
function er(e) {
	let t = $n.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.35",
		preconditionsOnly: !0,
		inspect: Qn
	});
	return $n.set(e, n), e.VC_SCOUT_REG_GUARD_20535 ||= n, n;
}
// src/domain/scout-action-preparation.ts
var tr = () => ({
	parserReturnedAction: !1,
	parserReturnedError: !1,
	propertyCount: 0,
	hasTeam: !1,
	hasSkill: !1,
	hasEvaluation: !1,
	hasPlayer: !1,
	hasZones: !1,
	hasTacticalMetadata: !1,
	hasVideoEvidence: !1
}), nr = (e) => e && typeof e == "object" ? e : null;
function rr(e) {
	try {
		let t = nr(e), n = nr(t?.action);
		if (!n) return Object.freeze({
			...tr(),
			parserReturnedError: !!t?.error
		});
		let r = (e) => e != null && e !== "";
		return Object.freeze({
			parserReturnedAction: !0,
			parserReturnedError: !!t?.error,
			propertyCount: Object.keys(n).length,
			hasTeam: r(n.team),
			hasSkill: r(n.skill),
			hasEvaluation: r(n.evaluation),
			hasPlayer: r(n.playerId) || r(n.playerNumberSnapshot) || r(n.playerLabel),
			hasZones: r(n.startZone) || r(n.endZone) || r(n.contactZone) || r(n.endCone),
			hasTacticalMetadata: [
				"serveType",
				"phase",
				"setTarget",
				"attackCombo",
				"attackDirection",
				"attackTempo",
				"blockers",
				"setterCall",
				"attackCode",
				"dvSetType",
				"skillSubtype"
			].some((e) => r(n[e])),
			hasVideoEvidence: [
				"scoutMs",
				"videoTime",
				"videoExactTime",
				"videoSourceKey",
				"videoSource",
				"videoExactSourceKey",
				"clipId"
			].some((e) => r(n[e]))
		});
	} catch {
		return Object.freeze(tr());
	}
}
function ir(e, t, n) {
	let r = n(e, t, null);
	return Object.freeze({
		mode: "native-once",
		nativeResult: r,
		facts: rr(r)
	});
}
// src/domain/scout-action-preparation-runtime.ts
var ar = /* @__PURE__ */ new WeakMap();
function or(e) {
	let t = ar.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.36",
		nativeOnly: !0,
		prepare: ir,
		inspect: rr
	});
	return ar.set(e, n), e.VC_SCOUT_PREPARE_20536 ||= n, n;
}
// src/domain/scout-code-lexer.ts
var sr = /^(R)?(\d+)(S|R|E|A|B|D|F|C)([#\+!\-\/=])?(?:\.([1-9])(?:>([1-9]))?)?(.*)$/, cr = /~(JF|JP|F|U)/, lr = /:(Z4|Z2|Z1|Z6|1T|31|BACK|PIPE|2T|OTR)/, ur = /\^(K1|K2|FB|TR)/, dr = /@([0-3])/;
function fr(e) {
	let t = String(e || "").trim().toUpperCase().replace(/\s+/g, "").match(sr);
	if (!t) return {
		kind: "error",
		error: "Código no reconocido."
	};
	let n = t[7] || "", r = n.match(cr)?.[1] || "";
	n = n.replace(cr, "");
	let i = n.match(lr)?.[1] || "";
	n = n.replace(lr, "");
	let a = n.match(ur)?.[1] || "";
	n = n.replace(ur, "");
	let o = n.match(dr)?.[1] || "";
	return n = n.replace(dr, ""), n ? {
		kind: "error",
		error: "Parte avanzada no reconocida: " + n
	} : {
		kind: "code",
		rival: !!t[1],
		number: t[2],
		skill: t[3],
		evaluation: t[4] || "!",
		startZone: t[5] || "",
		endZone: t[6] || "",
		serveType: r,
		combo: i,
		phase: a,
		blockers: o
	};
}
// src/domain/scout-code-lexer-runtime.ts
var pr = /* @__PURE__ */ new WeakMap();
function mr(e) {
	let t = pr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.37",
		syntaxOnly: !0,
		lex: fr
	});
	return pr.set(e, n), e.VC_SCOUT_LEXER_20537 ||= n, n;
}
// src/domain/scout-grammar-extensions.ts
var hr = (e) => String(e || "").trim().toUpperCase().replace(/\s+/g, ""), gr = /^((?:R)?\d+(?:S|R|E|A|B|D|F|C)(?:[#\+!\-\/=])?)\.([1-9])([A-D]?)(?:>([1-9])([A-D]?))?(.*)$/, _r = /^((?:R)?\d+A[#\+!\-\/=]?)\.([1-9][A-D]?)>C([1-8])(.*)$/, vr = [
	"Z4",
	"Z2",
	"Z1",
	"Z6",
	"1T",
	"31",
	"BACK",
	"PIPE",
	"2T",
	"OTR"
];
function yr(e) {
	let t = hr(e).match(gr);
	if (!t || !t[3] && !t[5]) return { kind: "pass" };
	let n = t[1], r = t[2], i = t[3] || "", a = t[4] || "", o = t[5] || "", s = t[6] || "";
	return {
		kind: "subzone",
		cleaned: n + "." + r + (a ? ">" + a : "") + s,
		startZone: r + i,
		endZone: a ? a + o : ""
	};
}
function br(e) {
	let t = hr(e).match(_r);
	return t ? {
		kind: "cone",
		cleaned: t[1] + t[4],
		startZone: t[2],
		endCone: Number(t[3])
	} : { kind: "pass" };
}
function xr(e) {
	let t = hr(e), n = t.match(/^(?:R)?\d+(S|R|E|A|B|D|F|C)/)?.[1] || "", r = t, i = r.match(/::([A-Z0-9]{1,6})/)?.[1] || "";
	if (r = r.replace(/::[A-Z0-9]{1,6}/, ""), !i && (n === "A" || n === "E")) {
		let e = r.match(/:([A-Z0-9]{1,6})/)?.[1] || "";
		e && !vr.includes(e) && (i = e, r = r.replace(":" + e, ""));
	}
	let a = "";
	(n === "A" || n === "E") && (a = r.match(/~([QUTMHO])/)?.[1] || "", a && (r = r.replace(/~[QUTMHO]/, "")));
	let o = r.match(/%([A-Z0-9]{1,8})/)?.[1] || "";
	o && (r = r.replace(/%[A-Z0-9]{1,8}/, ""));
	let s = r.match(/\|([FCBPS])/)?.[1] || "";
	s && (r = r.replace(/\|[FCBPS]/, ""));
	let c = r.match(/\?([A-Z0-9]{1,10})/)?.[1] || "";
	c && (r = r.replace(/\?[A-Z0-9]{1,10}/, ""));
	let l = r.match(/\$([A-Z0-9]{1,5})/)?.[1] || "";
	return l && (r = r.replace(/\$[A-Z0-9]{1,5}/, "")), {
		kind: "advanced",
		cleaned: r,
		skill: n,
		dvCode: i,
		tempo: a,
		subtype: o,
		setType: s,
		special: c,
		custom: l
	};
}
// src/domain/scout-grammar-extensions-runtime.ts
var Sr = /* @__PURE__ */ new WeakMap();
function Cr(e) {
	let t = Sr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.38",
		grammarOnly: !0,
		subzone: yr,
		advanced: xr,
		cone: br
	});
	return Sr.set(e, n), e.VC_SCOUT_EXTENSIONS_20538 ||= n, n;
}
// src/domain/scout-player-resolution.ts
function wr(e, t, n) {
	if (t) return {
		found: !0,
		fromPreviousAction: !1,
		player: t
	};
	if (n && typeof n == "object") {
		let t = n;
		if (String(t.playerNumberSnapshot) === String(e)) return {
			found: !0,
			fromPreviousAction: !0,
			player: {
				id: t.playerId,
				name: t.playerNameSnapshot,
				number: e
			}
		};
	}
	return {
		found: !1,
		fromPreviousAction: !1,
		player: null
	};
}
// src/domain/scout-player-resolution-runtime.ts
var Tr = /* @__PURE__ */ new WeakMap();
function Er(e) {
	let t = Tr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.40",
		pureOnly: !0,
		resolveOwn: wr
	});
	return Tr.set(e, n), e.VC_SCOUT_PLAYER_RESOLVER_20540 ||= n, n;
}
// src/domain/scout-action-builder.ts
function Dr(e, t) {
	return {
		...e || {},
		team: t.rival ? "opponent" : "ours",
		skill: t.skill,
		evaluation: t.evaluation,
		...t.zones,
		serveType: t.serve,
		phase: t.phase,
		setTarget: t.skill === "E" ? t.combo : "",
		attackCombo: t.skill === "A" ? t.combo : "",
		blockers: t.skill === "A" ? t.blockers : "",
		validationWarnings: []
	};
}
function Or(e, t, n) {
	let r = e;
	return {
		playerId: r.id,
		playerLabel: "",
		playerNameSnapshot: r.name || t || "",
		playerNumberSnapshot: r.number ?? n
	};
}
function kr(e, t, n) {
	return {
		playerId: null,
		playerLabel: e,
		playerNumberSnapshot: n,
		playerNameSnapshot: t || String(e || "").replace(/^#?\d+\s*[·-]?\s*/, "")
	};
}
// src/domain/scout-action-builder-runtime.ts
var Ar = /* @__PURE__ */ new WeakMap();
function jr(e) {
	let t = Ar.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.41",
		pureOnly: !0,
		buildBase: Dr,
		ownFields: Or,
		opponentFields: kr
	});
	return Ar.set(e, n), e.VC_SCOUT_ACTION_BUILDER_20541 ||= n, n;
}
// src/domain/scout-code-format.ts
function Mr(e, t) {
	let n = e || {}, r = t || {}, i = r.skill === "R" || r.skill === "D", a = String(n.contactZone || i && (r.endZone || r.startZone) || ""), o = String(n.sourceZone || (i && r.startZone && r.endZone ? r.startZone : "") || ""), s = i && !!a && !r.endZone && !r.startZone;
	return {
		contactZone: a,
		sourceZone: o,
		zoneInferred: !!n.zoneInferred,
		sourceActionId: n.sourceActionId == null ? null : Number(n.sourceActionId),
		migratedEndZone: s ? a : null
	};
}
function Nr(e, t) {
	let n = e, r = "";
	if (n.team === "opponent") r = "R" + (String(n.playerLabel || "").match(/\d+/)?.[0] || String(n.playerNumberSnapshot || "").match(/\d+/)?.[0] || String(n.playerLabel || "").replace(/\s+/g, "").slice(0, 4) || "?");
	else {
		let e = t;
		r = e?.number !== "" && e?.number != null ? String(e.number) : n.playerNumberSnapshot !== "" && n.playerNumberSnapshot != null ? String(n.playerNumberSnapshot) : "P";
	}
	if (r += String(n.skill) + (n.evaluation || "!"), n.startZone && n.endZone) r += `.${n.startZone}>${n.endZone}`;
	else if (n.skill === "R" || n.skill === "D") {
		let e = String(n.contactZone || n.endZone || n.startZone || "");
		e && (r += `.${e}`);
	}
	let i = n.skill === "R" ? n.receivedServeType : n.serveType;
	i && (r += `~${i}`);
	let a = n.setTarget || n.attackCombo;
	return a && (r += `:${a}`), n.skill === "A" && n.attackDirection && (r += `*${n.attackDirection}`), n.phase && (r += `^${n.phase}`), n.blockers !== "" && n.blockers != null && (r += `@${n.blockers}`), r;
}
// src/domain/scout-code-format-runtime.ts
var Pr = /* @__PURE__ */ new WeakMap();
function Fr(e) {
	let t = Pr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.42",
		pureOnly: !0,
		contact: Mr,
		buildCode: Nr
	});
	return Pr.set(e, n), e.VC_SCOUT_CODE_FORMAT_20542 ||= n, n;
}
// src/domain/scout-code-builder.ts
var Ir = {
	Q: "Quick",
	U: "Super",
	T: "Fast",
	M: "Medium",
	H: "High",
	O: "Other"
}, Lr = {
	F: "Front",
	C: "Centre",
	B: "Back",
	P: "Pipe",
	S: "Setter dump"
};
function Rr(e, t = 10) {
	return String(e || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, t);
}
function zr(e) {
	let t = e;
	if (t?.skill !== "B") return t;
	let n = String(t.startZone || t.contactZone || "");
	return {
		...t,
		startZone: n,
		endZone: n || ""
	};
}
function Br(e, t) {
	let n = t, r = e;
	if (n?.skill === "B") {
		let e = String(n.startZone || n.contactZone || "");
		e && (r = r.replace(`.${e}>${e}`, `.${e}`)), n.blockTargetNumber && (r += `&${String(n.blockTargetNumber).replace(/\D/g, "").slice(0, 3)}`);
	}
	let i = n?.skill === "A" ? n.attackCode : n?.skill === "E" ? n.setterCall : "", a = n?.skill === "A" ? n.attackTempo : n?.skill === "E" ? n.setTempo : "";
	if (i && (r += `::${Rr(i, 6)}`), a && Ir[a] && (r += `~${a}`), n?.skillSubtype && (r += `%${Rr(n.skillSubtype, 8)}`), n?.dvSetType && Lr[n.dvSetType] && (r += `|${n.dvSetType}`), n?.specialCode && (r += `?${Rr(n.specialCode, 10)}`), n?.customCode && (r += `$${Rr(n.customCode, 5)}`), n?.skill === "A" && n?.endCone && n?.startZone) {
		let e = `.${n.startZone}>C${n.endCone}`;
		r.includes(">C" + n.endCone) || (r = r.replace(/^((?:R)?(?:\d+|P)(?:S|R|E|A|B|D|F|C)[#\+!\-\/=])/, `$1${e}`));
	}
	return r;
}
// src/domain/scout-code-builder-runtime.ts
var Vr = /* @__PURE__ */ new WeakMap();
function Hr(e) {
	let t = Vr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.43",
		pureOnly: !0,
		prepare: zr,
		finish: Br
	});
	return Vr.set(e, n), e.VC_SCOUT_CODE_BUILDER_20543 ||= n, n;
}
// src/domain/scout-action-registration.ts
function Ur(e) {
	let t = e, n = String(t.startZone || ""), r = String(t.endZone || t.contactZone || ""), i;
	if (n && r) i = {
		startZone: n,
		endZone: r,
		contactZone: r,
		sourceZone: n,
		zoneInferred: !1
	};
	else {
		let e = r || n;
		i = {
			startZone: "",
			endZone: e,
			contactZone: e,
			sourceZone: "",
			zoneInferred: !1
		};
	}
	return {
		...i,
		contactZone: t.contactZone || i.contactZone,
		sourceZone: t.sourceZone || i.sourceZone
	};
}
// src/domain/scout-action-registration-runtime.ts
var Wr = /* @__PURE__ */ new WeakMap();
function Gr(e) {
	let t = Wr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.44",
		pureOnly: !0,
		prepareContact: Ur
	});
	return Wr.set(e, n), e.VC_SCOUT_REGISTRATION_20544 ||= n, n;
}
// src/domain/scout-registration-lane.ts
function Kr(e) {
	let { raw: t, match: n, before: r, port: i } = e, a = i.parse();
	if (a?.error || !a?.action) return {
		ok: !1,
		error: a?.error || "Código no reconocido.",
		before: r,
		after: r
	};
	if (i.isCurrent && !i.isCurrent()) return {
		ok: !1,
		error: "El partido o set ha cambiado. Vuelve a registrar la acción.",
		before: r,
		after: r
	};
	let o = i.push(a.action), s = i.countAfter();
	return o === !1 || s !== r + 1 ? {
		ok: !1,
		error: "La acción no se ha añadido al rally.",
		before: r,
		after: s
	} : {
		ok: !0,
		before: r,
		after: s,
		match: n,
		action: i.lastAction(),
		raw: String(t).toUpperCase().replace(/\s+/g, "")
	};
}
// src/domain/scout-registration-lane-runtime.ts
var qr = /* @__PURE__ */ new WeakMap();
function Jr(e) {
	let t = qr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.75",
		nativeOnly: !0,
		singleNativeWriter: !0,
		register: Kr
	});
	return qr.set(e, n), e.VC_SCOUT_REG_LANE_20575 ||= n, n;
}
// src/domain/scout-direct-action-lane.ts
function Yr(e) {
	let { action: t, expectedMatch: n, expectedSet: r, port: i } = e, a = i.current();
	return !a.open || !n || !r || a.match !== n || a.set !== r ? !1 : i.push(t);
}
// src/domain/scout-direct-action-runtime.ts
var Xr = /* @__PURE__ */ new WeakMap();
function Zr(e) {
	let t = Xr.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.76",
		nativeOnly: !0,
		singleNativeWriter: !0,
		dispatch: Yr
	});
	return Xr.set(e, n), e.VC_SCOUT_DIRECT_LANE_20576 ||= n, n;
}
// src/domain/rally-editor-lane.ts
function Qr(e) {
	try {
		let t = JSON.stringify(e);
		return typeof t == "string" ? t : null;
	} catch {
		return null;
	}
}
function $r(e) {
	if (!e.match || !e.set || !e.rally || !Array.isArray(e.actions)) return null;
	let t = Qr(e.actions);
	return t === null ? null : Object.freeze({
		match: e.match,
		set: e.set,
		rally: e.rally,
		sourceActions: e.actions,
		signature: t
	});
}
function ei(e, t) {
	return !!e && t.match === e.match && t.set === e.set && t.rally === e.rally && t.actions === e.sourceActions && t.actions !== null && Qr(t.actions) === e.signature;
}
function ti(e) {
	return e.actions.map((t, n) => {
		let r = e.codes[n];
		return typeof r == "string" && r !== t.code ? {
			...t,
			code: r
		} : t;
	});
}
function ni(e) {
	let { actions: t, command: n } = e;
	if (!Array.isArray(t) || !Number.isInteger(n.index)) return {
		changed: !1,
		actions: t
	};
	let r = t.slice();
	if (n.type === "remove") {
		if (n.index < 0 || n.index >= r.length) return {
			changed: !1,
			actions: t
		};
		r.splice(n.index, 1);
	} else if (n.type === "move") {
		let e = n.index + n.delta;
		if (!Number.isInteger(n.delta) || n.index < 0 || n.index >= r.length || e < 0 || e >= r.length || e === n.index) return {
			changed: !1,
			actions: t
		};
		let [i] = r.splice(n.index, 1);
		r.splice(e, 0, i);
	} else if (n.type === "insert") {
		if (n.index < 0 || n.index > r.length || !n.action) return {
			changed: !1,
			actions: t
		};
		r.splice(n.index, 0, n.action);
	} else return {
		changed: !1,
		actions: t
	};
	return {
		changed: !0,
		actions: r
	};
}
function ri(e) {
	let t = () => ({
		ok: !1,
		kind: "stale",
		error: "El partido o rally se ha modificado. Vuelve a abrir el editor."
	});
	if (!ei(e.scope, e.current())) return t();
	let n = [];
	for (let r = 0; r < e.codes.length; r++) {
		if (!ei(e.scope, e.current())) return t();
		let { raw: i, oldAction: a } = e.codes[r], o = e.parse(i, a);
		if (o?.error || !o?.action) return {
			ok: !1,
			kind: "invalid",
			error: o?.error || "Código no reconocido.",
			index: r
		};
		o.action.seq = r + 1, n.push(o.action);
	}
	return ei(e.scope, e.current()) ? {
		ok: !0,
		actions: n
	} : t();
}
// src/domain/rally-editor-lane-runtime.ts
var ii = /* @__PURE__ */ new WeakMap();
function ai(e) {
	let t = ii.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.77",
		nativeOnly: !0,
		singleNativeWriter: !0,
		capture: $r,
		current: ei,
		syncCodes: ti,
		draft: ni,
		prepare: ri
	});
	return ii.set(e, n), e.VC_RALLY_EDITOR_LANE_20577 ||= n, n;
}
// src/domain/scout-historical-restore-gate.ts
function oi(e) {
	if (!Array.isArray(e)) return null;
	try {
		let t = JSON.stringify(e);
		return typeof t == "string" ? t : null;
	} catch {
		return null;
	}
}
function si(e) {
	return !e || typeof e == "object" && e.status === "finished";
}
function ci(e) {
	if (!si(e.activeMatch)) return null;
	let t = oi(e.matches);
	return t === null ? null : Object.freeze({
		teamKey: e.teamKey,
		activeId: e.activeId,
		activeMatch: e.activeMatch,
		matches: e.matches,
		signature: t
	});
}
function li(e, t) {
	return !!e && si(t.activeMatch) && t.teamKey === e.teamKey && t.activeId === e.activeId && t.activeMatch === e.activeMatch && t.matches === e.matches && oi(t.matches) === e.signature;
}
// src/domain/scout-historical-restore-runtime.ts
var ui = /* @__PURE__ */ new WeakMap();
function di(e) {
	let t = ui.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.78",
		nativeOnly: !0,
		singleNativeWriter: !0,
		capture: ci,
		current: li
	});
	return ui.set(e, n), e.VC_HISTORICAL_RESTORE_LANE_20578 ||= n, n;
}
// src/domain/scout-rally-command-lane.ts
function fi(e) {
	return !!e && Number.isSafeInteger(e.rallies) && e.rallies >= 0 && Number.isSafeInteger(e.score?.us) && e.score.us >= 0 && Number.isSafeInteger(e.score?.op) && e.score.op >= 0;
}
function pi(e, t) {
	return !!e && e.match === t.expectedMatch;
}
function mi(e, t, n, r) {
	return fi(t) ? n === "undo" ? t.rallies === e.rallies - 1 : t.rallies === e.rallies + 1 && t.score.us === e.score.us + +(r === "ours") && t.score.op === e.score.op + +(r === "opponent") : !1;
}
function hi(e) {
	let { before: t, kind: n, winner: r, port: i } = e, a = (e, n = !1, r = t, i) => Object.freeze({
		ok: e === "committed",
		dispatched: n,
		reason: e,
		before: t,
		after: r,
		...i === void 0 ? {} : { error: i }
	});
	if (!fi(t) || n !== "point" && n !== "undo" || n === "point" && r !== "ours" && r !== "opponent" || n === "undo" && t.rallies === 0) return a("invalid");
	let o;
	try {
		o = i.current();
	} catch (e) {
		return a("stale-before", !1, t, e);
	}
	if (!pi(o, e) || o.set !== e.expectedSet) return a("stale-before");
	let s;
	try {
		i.dispatch();
	} catch (e) {
		s = e;
	}
	let c = t;
	try {
		c = i.read();
	} catch (e) {
		return a("unverified", !0, t, e);
	}
	let l;
	try {
		l = i.current();
	} catch (e) {
		return a("stale-after", !0, c, e);
	}
	return pi(l, e) ? mi(t, c, n, r) ? a("committed", !0, c, s) : a(s === void 0 ? "unverified" : "native-error", !0, c, s) : a("stale-after", !0, c, s);
}
// src/domain/scout-rally-command-runtime.ts
var gi = /* @__PURE__ */ new WeakMap();
function _i(e) {
	let t = gi.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.79",
		nativeOnly: !0,
		singleNativeWriter: !0,
		run: hi
	});
	return gi.set(e, n), e.VC_RALLY_COMMAND_LANE_20579 ||= n, n;
}
// src/domain/scout-rally-controller.ts
function vi(e) {
	let t = !1, n = !1, r = 0, i = 0, a = 0, o = 0, s = 0, c = 0, l = "idle";
	function u(t, n) {
		try {
			e.status(t, n);
		} catch (t) {
			e.logError("V20.5.80 status failed", t);
		}
	}
	function d() {
		try {
			e.refresh();
		} catch (t) {
			e.logError("V20.5.80 refresh failed", t);
		}
	}
	function f(e, t, n, r = !1) {
		return l = e, s++, u(t, n), r && d(), !1;
	}
	function p(p, m = "ours") {
		if (p === "point" ? r++ : i++, p === "point" ? t : n) return l = "busy", c++, s++, !1;
		p === "point" ? t = !0 : n = !0;
		try {
			let t = e.selectedMatch(), n = t ? e.selectedSet(t) : null;
			if (p === "point" && (!t || !n || t.status === "finished" || n.finished)) return f("no-open-set", "No hay un set abierto para añadir el punto.", "warn");
			if (!t || !n) return f("no-scouting", "No hay un scouting activo.", "bad");
			let r = {
				score: e.score(n),
				rallies: e.rallies(n)
			};
			if (p === "undo" && r.rallies === 0) return f("nothing-to-undo", "No hay rallies cerrados para deshacer.", "warn");
			let i = hi({
				kind: p,
				winner: m,
				expectedMatch: t,
				expectedSet: n,
				before: r,
				port: {
					current: () => ({
						match: e.activeMatch(),
						set: e.activeSet(t)
					}),
					dispatch: () => (a++, p === "point" ? e.nativePoint(m) : e.nativeUndo()),
					read: () => ({
						score: e.score(n),
						rallies: e.rallies(n)
					})
				}
			});
			if (!i.ok) {
				e.logError("V20.5.80 rally command failed", i.reason, i.error, {
					kind: p,
					before: r,
					after: i.after,
					dispatched: i.dispatched
				});
				let t = i.reason === "stale-before";
				return f(i.reason, t ? "El partido o set ha cambiado; no se ejecutó la orden." : p === "point" ? "No se ha podido guardar el punto correctamente. No se hará un segundo intento automático." : "No se ha podido deshacer el rally correctamente. No se hará un segundo intento automático.", t ? "warn" : "bad", !0);
			}
			return o++, l = "committed", u(p === "point" ? `✓ Punto guardado ${i.after.score.us}-${i.after.score.op} · rally ${i.after.rallies}.` : `↶ Rally deshecho · ${r.score.us}-${r.score.op} → ${i.after.score.us}-${i.after.score.op}.`, "ok"), d(), !0;
		} catch (t) {
			return e.logError("V20.5.80 controller exception", p, t), f("controller-error", p === "point" ? "No se ha podido procesar el punto. No se hará un segundo intento automático." : "No se ha podido procesar Deshacer. No se hará un segundo intento automático.", "bad", !0);
		} finally {
			let r = () => {
				p === "point" ? t = !1 : n = !1;
			};
			try {
				e.scheduleUnlock(r);
			} catch (t) {
				e.logError("V20.5.80 command cooldown failed", t), r();
			}
		}
	}
	return Object.freeze({
		awardPoint: (e) => p("point", e === "opponent" ? "opponent" : "ours"),
		undoRally: () => p("undo"),
		diagnostics: () => Object.freeze({
			pointAttempts: r,
			undoAttempts: i,
			nativeDispatches: a,
			committed: o,
			rejected: s,
			busyRejected: c,
			lastReason: l,
			pointBusy: t,
			undoBusy: n
		})
	});
}
// src/domain/scout-rally-controller-runtime.ts
var yi = /* @__PURE__ */ new WeakMap();
function bi(e) {
	let t = yi.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.80",
		nativeOnly: !0,
		singleNativeWriter: !0,
		create: vi
	});
	return yi.set(e, n), e.VC_RALLY_CONTROLLER_20580 ||= n, n;
}
// src/domain/scout-native-score-rules.ts
function xi(e) {
	return Number(e) === 5 ? 15 : 25;
}
function Si(e) {
	let t = xi(e.number), n = Number(e.scoreUs), r = Number(e.scoreOpponent);
	return (n >= t || r >= t) && Math.abs(n - r) >= 2;
}
function Ci(e) {
	let t = Array.isArray(e?.sets) ? e.sets.filter((e) => e?.finished) : [];
	return Object.freeze({
		us: t.filter((e) => e.winner === "ours").length,
		opponent: t.filter((e) => e.winner === "opponent").length
	});
}
function wi(e, t = 1) {
	let n = Number(t) >= 0 ? e.slice(1).concat(e[0]) : [e[5], ...e.slice(0, 5)];
	return Object.freeze(n);
}
// src/domain/scout-native-score-rules-runtime.ts
var Ti = /* @__PURE__ */ new WeakMap();
function Ei(e) {
	let t = Ti.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.81",
		nativeOnly: !0,
		singleNativeWriter: !0,
		target: xi,
		hasWinner: Si,
		countWonSets: Ci,
		rotateValues: wi
	});
	return Ti.set(e, n), e.VC_NATIVE_SCORE_RULES_20581 ||= n, n;
}
// src/domain/scout-native-rally-plan.ts
function Di(e, t = 1) {
	return (Math.min(6, Math.max(1, Number(e) || 1)) - 1 + (Number(t) >= 0 ? -1 : 1) + 6) % 6 + 1;
}
function Oi(e) {
	let t = e.winner === "ours", n = t && e.servingBefore === "opponent", r = !t && e.servingBefore === "ours";
	return Object.freeze({
		scoreUs: t ? Number(e.scoreUs) + 1 : e.scoreUs,
		scoreOpponent: t ? e.scoreOpponent : Number(e.scoreOpponent) + 1,
		winner: e.winner === "opponent" ? "opponent" : "ours",
		servingTeam: t ? "ours" : "opponent",
		rotateOurs: n,
		rotateOpponent: r,
		rotationNo: n ? Di(e.rotationNo, 1) : e.rotationNo,
		opponentRotationNo: r ? Di(e.opponentRotationNo, 1) : e.opponentRotationNo
	});
}
function ki(e) {
	let t = e.scoreBefore;
	return Object.freeze({
		scoreUs: Number(t?.us) || 0,
		scoreOpponent: Number(t?.opponent) || 0,
		servingTeam: e.servingBefore,
		rotationNo: e.rotationBefore,
		opponentRotationNo: e.opponentRotationBefore || 1
	});
}
// src/domain/scout-native-rally-plan-runtime.ts
var Ai = /* @__PURE__ */ new WeakMap();
function ji(e) {
	let t = Ai.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.6.0",
		nativeOnly: !0,
		singleNativeWriter: !0,
		nextRotation: Di,
		point: Oi,
		undo: ki
	});
	return Ai.set(e, n), e.VC_NATIVE_RALLY_PLAN_2060 ||= n, n;
}
// src/state/shared-rally-timeline.ts
var Mi = (e) => t(e), Ni = (e) => String(e ?? "").trim(), Pi = (e) => e !== "" && e != null && Number.isInteger(Number(e)) && Number(e) > 0;
function Fi(t) {
	let n = Mi(e(t)?.sets), r = [];
	for (let t = 0; t < n.length; t++) {
		if (!(t in n)) continue;
		let i = n[t], a = Mi(e(i)?.rallies);
		for (let e = 0; e < a.length; e++) e in a && r.push({
			set: i,
			rally: a[e],
			setIndex: t,
			rallyIndex: e
		});
	}
	return r;
}
function Ii(t) {
	let n = Mi(e(t)?.sets);
	for (let t = n.length - 1; t >= 0; t--) {
		if (!(t in n)) continue;
		let r = n[t], i = Mi(e(r)?.rallies);
		for (let e = i.length - 1; e >= 0; e--) if (e in i) return {
			set: r,
			rally: i[e],
			setIndex: t,
			rallyIndex: e
		};
	}
	return null;
}
function Li(e) {
	return Fi(e).map((e) => e.rally);
}
function Ri(t) {
	return Fi(t).map((t) => {
		let n = e(t.set), r = e(t.rally), { setIndex: i, rallyIndex: a } = t;
		return {
			key: `${i}:${a}:${Ni(r?.id ?? "")}`,
			setIndex: i,
			rallyIndex: a,
			setNo: n?.number ?? i + 1,
			rallyNo: a + 1,
			id: r?.id,
			rally: t.rally,
			actions: Mi(r?.actions),
			winner: r?.winner || null,
			rotation: r?.rotationBefore ?? null,
			before: r?.scoreBefore,
			after: r?.scoreAfter
		};
	});
}
function zi(t, n = 5) {
	let r = Mi(e(t)?.sets), i = [], a = Number.isInteger(n) && n >= 0 ? Math.min(n, 50) : 5;
	for (let t = r.length - 1; t >= 0 && i.length < a; t--) {
		let n = e(r[t]), o = Mi(n?.rallies);
		for (let r = o.length - 1; r >= 0 && i.length < a; r--) {
			let a = e(o[r]);
			if (!o[r]) continue;
			let s = a?.winner === "ours" ? "Punto propio" : a?.winner === "opponent" ? "Punto rival" : "Sin resultado", c = Mi(a?.actions), l = e(c[c.length - 1]);
			i.push({
				set: Pi(n?.number) ? Number(n?.number) : t + 1,
				index: r + 1,
				winner: s,
				skill: Ni(l?.skill) || "",
				code: Ni(l?.code) || "",
				actions: c.length
			});
		}
	}
	return i;
}
// src/state/shared-rally-timeline-runtime.ts
var Bi = /* @__PURE__ */ new WeakMap();
function Vi(e) {
	let t = Bi.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.6.2",
		readOnly: !0,
		canonicalReferences: !0,
		entries: Fi,
		last: Ii,
		rallies: Li,
		review: Ri,
		recent: zi
	});
	return Bi.set(e, n), e.VC_RALLY_TIMELINE_2062 ||= n, n;
}
// src/state/bootstrap-coordinator.ts
var Hi = /* @__PURE__ */ new WeakMap(), Ui = (e) => !!e && e.VERSION === "20.6.3" && e.singleInstance === !0 && e.nativeWritersPreserved === !0 && Object.isFrozen(e) && typeof e.start == "function" && typeof e.diagnostics == "function";
function Wi(e, t) {
	let n = e.VC_APP_BOOTSTRAP_2063;
	if (Ui(n)) return n;
	let r = Hi.get(e);
	if (r) return r;
	let i = "created", a = 0, o = 0, s = 0, c = !1, l = null, u = (e) => {
		s++, i = "failed", c = !1, l = e instanceof Error ? e.message : String(e);
	}, d = () => {
		if (i === "waiting" || i === "installing") {
			c = !1, i = "mounting", o++;
			try {
				t.mountUi(), i = "ready";
			} catch (e) {
				throw u(e), e;
			}
		}
	}, f = Object.freeze({
		VERSION: "20.6.3",
		singleInstance: !0,
		nativeWritersPreserved: !0,
		start: () => {
			if (i !== "created") return i === "installing" || i === "waiting" || i === "mounting" || i === "ready";
			i = "installing", a++;
			try {
				return t.installBridges(), e.document.readyState === "loading" ? (i = "waiting", c = !0, e.document.addEventListener("DOMContentLoaded", d, { once: !0 })) : d(), !0;
			} catch (e) {
				throw s === 0 && u(e), e;
			}
		},
		diagnostics: () => Object.freeze({
			version: "20.6.3",
			phase: i,
			bridgeRuns: a,
			mountRuns: o,
			listenerPending: c,
			failures: s,
			lastError: l
		})
	});
	return Hi.set(e, f), e.VC_APP_BOOTSTRAP_2063 = f, f;
}
// src/state/runtime-health.ts
var Gi = (e) => {
	try {
		return {
			ok: !0,
			value: e()
		};
	} catch {
		return { ok: !1 };
	}
}, Ki = (e) => typeof e == "function";
function qi(t) {
	let n = Gi(() => t.VC_APP_BOOTSTRAP_2063?.diagnostics?.().phase), r = n.ok && n.value === "ready" ? "ready" : n.ok && n.value === "failed" ? "failed" : n.ok && n.value ? "waiting" : "unavailable", i = T(t), a = t.VC_SCOUT_VIDEO_BRIDGE, o = a ? Gi(() => Ki(a.getActive) ? e(a.getActive?.()) : null) : null, s = i && o?.ok && o.value ? i === o.value : null, c = t.VC_MATCH_CONTEXT_2061, l = i && c?.VERSION === "20.6.1" && c.readOnly === !0 ? Gi(() => Ki(c.getSet) ? c.getSet(i) : null) : null, u = i && a ? Gi(() => Ki(a.getCurrentSet) ? e(a.getCurrentSet?.(i)) : null) : null, d = l?.ok && u?.ok && l.value && u.value ? l.value === u.value : null, f = Gi(() => t.liveDelayDiagnostics?.()), p = f.ok ? e(f.value) : null, m = typeof p?.running == "boolean" ? p.running : null, h = t.VC_DEVICE_SYNC, g = h ? Gi(() => Ki(h.diagnostics) ? h.diagnostics?.() : null) : null, _ = g?.ok ? e(g.value) : null, v = typeof _?.cloudConnected == "boolean" ? _.cloudConnected : null, y = typeof _?.realtimeState == "string" ? _.realtimeState === "SUBSCRIBED" : null, b = _?.liveOtherDeviceCount, x = v === !0 && y === !0 && typeof b == "number" && Number.isSafeInteger(b) && b >= 0 ? b : null, S = Gi(() => Ki(t.VC_SYNC_2011_JOURNAL?.inspect)), C = [];
	r === "failed" && C.push("El arranque del módulo TypeScript no ha finalizado."), s === !1 && C.push("Los lectores de Scouting señalan partidos diferentes."), d === !1 && C.push("Los lectores de vídeo y Scouting señalan sets diferentes."), o && !o.ok && C.push("No ha sido posible consultar el lector nativo de vídeo."), u && !u.ok && C.push("No ha sido posible consultar el set del vídeo."), g && !g.ok && C.push("No ha sido posible consultar el estado de sincronización."), S.ok || C.push("No ha sido posible comprobar la disponibilidad del diario local."), r === "ready" && !a && C.push("El módulo nativo de vídeo no está disponible."), r === "ready" && !h && C.push("El módulo de sincronización no está disponible.");
	let w = r === "failed" ? "blocked" : r === "ready" ? C.length ? "attention" : "ready" : "waiting";
	return Object.freeze({
		version: "20.6.4",
		readOnly: !0,
		overall: w,
		bootstrap: r,
		scouting: Object.freeze({
			active: !!i,
			matchSourcesAgree: s,
			setSourcesAgree: d
		}),
		video: Object.freeze({
			moduleAvailable: !!a,
			liveDelayRunning: m
		}),
		sync: Object.freeze({
			deviceModuleAvailable: !!h,
			cloudConnected: v,
			realtimeSubscribed: y,
			otherDevices: x,
			journalAvailable: S.ok && S.value
		}),
		warnings: Object.freeze(C)
	});
}
// src/state/runtime-health-runtime.ts
var Ji = /* @__PURE__ */ new WeakMap(), Yi = /* @__PURE__ */ new WeakSet();
function Xi(e) {
	let t = Ji.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.6.4",
		readOnly: !0,
		inspect: () => qi(e)
	});
	Ji.set(e, n);
	let r = e.VC_RUNTIME_HEALTH_2064;
	return r && r.VERSION === "20.6.4" && r.readOnly === !0 && typeof r.inspect == "function" || (e.VC_RUNTIME_HEALTH_2064 = n), n;
}
function Zi(e) {
	let t = e.document.getElementById("vc2064-check"), n = e.document.getElementById("vc2064-status");
	if (!t || !n) return null;
	let r = Xi(e);
	return Yi.has(t) || (Yi.add(t), t.addEventListener("click", () => {
		let e = r.inspect(), t = e.bootstrap === "ready" ? "Listo" : e.bootstrap === "failed" ? "Falló" : e.bootstrap === "waiting" ? "Iniciando" : "No disponible", i = e.scouting.active ? "Partido activo" : "Sin partido activo", a = e.video.moduleAvailable ? "Módulo disponible" : "Módulo no detectado", o = e.sync.cloudConnected === !0 && e.sync.realtimeSubscribed === !0 ? "Conectada a Realtime" : e.sync.cloudConnected === !1 || e.sync.realtimeSubscribed === !1 ? "Desconectada" : "Estado no verificado", s = e.sync.otherDevices === null ? "—" : String(e.sync.otherDevices);
		n.textContent = `Arranque: ${t} · Scouting: ${i} · Vídeo: ${a} · Nube: ${o} · Otros dispositivos: ${s}` + (e.warnings.length ? ` · Avisos: ${e.warnings.join(" ")}` : ""), n.dataset.state = e.overall;
	})), r;
}
// src/domain/scout-action-metadata.ts
function Qi(e) {
	return String(e || "").match(/[1-9]/)?.[0] || "";
}
function $i(e) {
	return String(e || "").toUpperCase().match(/[A-D]/)?.[0] || "";
}
function ea(e, t) {
	let n = e, r = t, i = n?.skill || "", a = String(n?.startZone || ""), o = String(n?.endZone || ""), s = String(n?.contactZone || (i === "R" || i === "D" ? o || a : "") || ""), c = Qi(n?.dvStartZone || a), l = Qi(n?.dvEndZone || o), u = $i(n?.dvEndSubzone || o), d = n?.dvSourceActionId == null ? null : Number(n.dvSourceActionId);
	if (i === "R" || i === "D") {
		let e = i === "R" ? "S" : "A", t = n?.team === "ours" ? "opponent" : "ours", a = [...Array.isArray(r?.liveRally?.actions) ? r.liveRally.actions : []].reverse().find((n) => n.team === t && n.skill === e);
		a && (c = Qi(a.startZone), l = Qi(a.endZone), u = $i(a.endZone), d = Number(a.id) || null);
	}
	let f = r?.servingTeam === "opponent" ? "opponent" : "ours", p = n?.team === f ? "Breakpoint" : "Sideout", m = i === "S" ? "Serve" : n?.phase === "K1" ? "Reception" : "Transition", h = "";
	return i === "A" && (h = n?.phase === "K1" ? "Reception" : p === "Breakpoint" ? "Transition breakpoint" : "Transition sideout"), {
		contactZone: s,
		dvStartZone: c,
		dvEndZone: n?.endCone ? "" : l,
		dvEndSubzone: n?.endCone ? "" : u,
		dvEndCone: n?.endCone ? Number(n.endCone) : null,
		dvSourceActionId: d,
		dvPointPhase: p,
		dvPhase: m,
		dvAttackPhase: h
	};
}
function ta(e) {
	let t = e;
	for (let e of [
		"videoTimestamp",
		"liveVideoTime",
		"videoAction",
		"videoTime"
	]) {
		let n = t?.[e];
		if (n == null || n === "") continue;
		let r = Number(n);
		if (Number.isFinite(r) && r >= 0) return r;
	}
	return null;
}
function na(e, t) {
	let n = e || {}, r = t, i = [
		n.videoTimestamp,
		n.liveVideoTime,
		r.videoAction,
		n.videoAction,
		r.videoTime,
		n.videoTime
	].filter((e) => e != null && e !== "").map(Number).find(Number.isFinite);
	return Number.isFinite(i) ? Math.max(0, i) : null;
}
// src/domain/scout-action-metadata-runtime.ts
var ra = /* @__PURE__ */ new WeakMap();
function ia(e) {
	let t = ra.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.45",
		pureOnly: !0,
		dvFields: ea,
		actionTime: ta,
		normalizeTime: na
	});
	return ra.set(e, n), e.VC_SCOUT_ACTION_METADATA_20545 ||= n, n;
}
// src/domain/scout-action-normalizer.ts
var aa = {
	S: "Saque",
	R: "Recepción",
	E: "Colocación",
	A: "Ataque",
	B: "Bloqueo",
	D: "Defensa",
	F: "Freeball",
	C: "Cobertura"
}, oa = [
	"#",
	"+",
	"!",
	"-",
	"/",
	"="
], sa = [
	"F",
	"JF",
	"JP",
	"U"
], ca = [
	"K1",
	"K2",
	"FB",
	"TR"
], la = [
	"Z4",
	"Z2",
	"Z1",
	"Z6",
	"1T",
	"31",
	"BACK",
	"PIPE",
	"2T",
	"OTR"
];
function ua(e, t, n) {
	let r = e || {};
	return {
		...e && typeof e == "object" && !Array.isArray(e) ? e : {},
		id: t,
		seq: Number(r?.seq) || 1,
		team: r?.team === "opponent" ? "opponent" : "ours",
		playerId: r?.playerId != null && r?.playerId !== "" ? Number(r.playerId) : null,
		playerLabel: String(r?.playerLabel || ""),
		playerNameSnapshot: String(r?.playerNameSnapshot || ""),
		playerNumberSnapshot: r?.playerNumberSnapshot ?? "",
		skill: aa[r?.skill] ? r.skill : "S",
		evaluation: oa.includes(r?.evaluation) ? r.evaluation : "!",
		startZone: String(r?.startZone || ""),
		endZone: String(r?.endZone || ""),
		serveType: sa.includes(r?.serveType) ? r.serveType : "",
		phase: ca.includes(r?.phase) ? r.phase : "",
		setTarget: la.includes(r?.setTarget) ? r.setTarget : "",
		attackCombo: la.includes(r?.attackCombo) ? r.attackCombo : "",
		attackTempo: [
			"RAP",
			"MED",
			"ALT"
		].includes(r?.attackTempo) ? r.attackTempo : "",
		blockers: [
			"0",
			"1",
			"2",
			"3"
		].includes(String(r?.blockers)) ? String(r.blockers) : "",
		code: String(r?.code || ""),
		validationWarnings: (Array.isArray(r?.validationWarnings) ? r.validationWarnings : []).map(String).slice(0, 8),
		createdAt: n,
		scoutMs: Math.max(0, Number(r?.scoutMs) || 0),
		videoTime: r?.videoTime == null ? null : Number(r.videoTime),
		videoSource: String(r?.videoSource || "")
	};
}
// src/domain/scout-action-normalizer-runtime.ts
var da = /* @__PURE__ */ new WeakMap();
function fa(e) {
	let t = da.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.46",
		pureOnly: !0,
		normalizeBase: ua
	});
	return da.set(e, n), e.VC_SCOUT_ACTION_NORMALIZER_20546 ||= n, n;
}
// src/domain/scout-action-tactical-fields.ts
function pa(e, t) {
	let n = e || {}, r = t, i = [
		"LIN",
		"DC",
		"DL"
	].includes(String(n?.attackDirection || "")) ? String(n.attackDirection) : "", a = [
		"F",
		"JF",
		"JP",
		"U"
	].includes(String(n?.receivedServeType || "")) ? String(n.receivedServeType) : "";
	r.skill === "R" && !a && [
		"F",
		"JF",
		"JP",
		"U"
	].includes(String(n?.serveType || "")) && (a = String(n.serveType));
	let o = r.skill === "R" ? "" : r.serveType, s = String(n?.blockTargetNumber || "").replace(/\D/g, "").slice(0, 3), c = String(n?.blockTargetLabel || "");
	return r.skill !== "B" && (s = "", c = ""), {
		attackDirection: i,
		receivedServeType: a,
		serveType: o,
		blockTargetNumber: s,
		blockTargetLabel: c
	};
}
// src/domain/scout-action-tactical-fields-runtime.ts
var ma = /* @__PURE__ */ new WeakMap();
function ha(e) {
	let t = ma.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.47",
		pureOnly: !0,
		normalize: pa
	});
	return ma.set(e, n), e.VC_SCOUT_TACTICAL_FIELDS_20547 ||= n, n;
}
// src/domain/scout-action-advanced-fields.ts
var ga = {
	Q: "Quick",
	U: "Super",
	T: "Fast",
	M: "Medium",
	H: "High",
	O: "Other"
}, _a = {
	F: "Front",
	C: "Centre",
	B: "Back",
	P: "Pipe",
	S: "Setter dump"
}, va = {
	A: {
		HSP: "Hard spike",
		SSP: "Soft spike/topspin",
		TIP: "Tip"
	},
	E: {
		"1H": "1 hand set",
		"2H": "2 hands set",
		BUMP: "Bump set",
		UND: "Underhand set",
		OTH: "Other set"
	},
	R: {
		L: "On left",
		R: "On right",
		LOW: "Low",
		OH: "Overhand",
		MID: "Middle line"
	},
	B: {
		AST: "Block assist",
		ATT: "Block attempt",
		SOFT: "Block on soft spike"
	},
	D: {
		COV: "Spike cover",
		AB: "After block",
		EMG: "Emergency",
		TIP: "Tip",
		SOFT: "Soft spike"
	}
}, ya = {
	RAP: "T",
	MED: "M",
	ALT: "H"
}, ba = (e, t = 10) => String(e || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, t), xa = (e) => e && Number.isFinite(Number(e.x)) && Number.isFinite(Number(e.y)) ? {
	x: Number(e.x),
	y: Number(e.y)
} : null;
function Sa(e, t) {
	let n = e, r = t, i = ba(n?.attackTempo || n?.setTempo || r.attackTempo || "", 3), a = ga[i] ? i : ya[i] || "", o = r.skill === "A" ? a : "", s = r.skill === "E" ? a : "", c = r.skill === "A" ? ba(n?.attackCode || "", 6) : "", l = r.skill === "E" ? ba(n?.setterCall || "", 6) : "", u = (r.skill === "A" || r.skill === "E") && _a[String(n?.dvSetType || "").toUpperCase()] ? String(n?.dvSetType).toUpperCase() : "", d = ba(n?.skillSubtype || "", 8);
	return {
		attackTempo: o,
		setTempo: s,
		attackCode: c,
		setterCall: l,
		dvSetType: u,
		skillSubtype: va[r.skill]?.[d] ? d : "",
		specialCode: ba(n?.specialCode || "", 10),
		customCode: ba(n?.customCode || "", 5),
		locationMode: n?.locationMode === "cones" ? "cones" : "zones",
		endCone: n?.endCone != null && /^[1-8]$/.test(String(n.endCone)) ? Number(n.endCone) : null,
		startCoordinate: xa(n?.startCoordinate),
		endCoordinate: xa(n?.endCoordinate),
		contactCoordinate: xa(n?.contactCoordinate),
		contactZone: String(n?.contactZone || r.contactZone || ""),
		dvStartZone: String(n?.dvStartZone || ""),
		dvEndZone: String(n?.dvEndZone || ""),
		dvEndSubzone: String(n?.dvEndSubzone || ""),
		dvEndCone: n?.dvEndCone != null && Number.isFinite(Number(n.dvEndCone)) ? Number(n.dvEndCone) : null,
		dvSourceActionId: n?.dvSourceActionId == null ? null : Number(n.dvSourceActionId),
		dvPointPhase: String(n?.dvPointPhase || ""),
		dvPhase: String(n?.dvPhase || ""),
		dvAttackPhase: String(n?.dvAttackPhase || "")
	};
}
// src/domain/scout-action-advanced-fields-runtime.ts
var Ca = /* @__PURE__ */ new WeakMap();
function wa(e) {
	let t = Ca.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.48",
		pureOnly: !0,
		normalize: Sa
	});
	return Ca.set(e, n), e.VC_SCOUT_ADVANCED_FIELDS_20548 ||= n, n;
}
// src/domain/scout-action-identity-fields.ts
function Ta(e, t, n) {
	let r = e, i = t, a = {
		uid: String(r?.uid || `act_${i.id}`),
		videoStart: r?.videoStart == null ? null : Number(r.videoStart),
		videoAction: r?.videoAction == null ? null : Number(r.videoAction),
		videoEnd: r?.videoEnd == null ? null : Number(r.videoEnd),
		clipId: String(r?.clipId || "")
	};
	return n && (a.opponentPlayerUid = String(r?.opponentPlayerUid || "")), a;
}
// src/domain/scout-action-identity-fields-runtime.ts
var Ea = /* @__PURE__ */ new WeakMap();
function Da(e) {
	let t = Ea.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.49",
		pureOnly: !0,
		normalize: Ta
	});
	return Ea.set(e, n), e.VC_SCOUT_IDENTITY_FIELDS_20549 ||= n, n;
}
// src/domain/scout-match-video-container.ts
function Oa(e) {
	let t = e?.video;
	return {
		syncOffset: t?.syncOffset == null ? null : Number(t.syncOffset),
		source: String(t?.source || ""),
		clips: Array.isArray(t?.clips) ? t.clips : []
	};
}
// src/domain/scout-match-video-container-runtime.ts
var ka = /* @__PURE__ */ new WeakMap();
function Aa(e) {
	let t = ka.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.50",
		pureOnly: !0,
		normalize: Oa
	});
	return ka.set(e, n), e.VC_SCOUT_MATCH_VIDEO_20550 ||= n, n;
}
// src/domain/scout-match-video-overlay.ts
function ja(e, t) {
	let n = e, r = t, i = n?.video && typeof n.video == "object" ? n.video : {}, a = r?.video, o = i.clips || a?.clips;
	return {
		syncOffset: i.syncOffset == null ? a?.syncOffset ?? null : Number(i.syncOffset),
		source: String(i.source || a?.source || ""),
		fileSize: Math.max(0, Number(i.fileSize) || 0),
		lastModified: Math.max(0, Number(i.lastModified) || 0),
		mimeType: String(i.mimeType || ""),
		duration: i.duration == null ? null : Number(i.duration),
		syncedAt: i.syncedAt ? String(i.syncedAt) : null,
		anchor: i.anchor && typeof i.anchor == "object" ? i.anchor : null,
		preRoll: Math.max(0, Number(i.preRoll ?? 2)),
		postRoll: Math.max(0, Number(i.postRoll ?? 2)),
		clips: Array.isArray(o) ? o : []
	};
}
// src/domain/scout-match-video-overlay-runtime.ts
var Ma = /* @__PURE__ */ new WeakMap();
function Na(e) {
	let t = Ma.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.51",
		pureOnly: !0,
		normalize: ja
	});
	return Ma.set(e, n), e.VC_SCOUT_VIDEO_OVERLAY_20551 ||= n, n;
}
// src/domain/scout-match-manual-result.ts
var Pa = (e) => Array.isArray(e) ? e : [];
function Fa(e, t) {
	let n = e, r = t, i = Pa(n?.sets);
	return {
		sets: Pa(r?.sets).map((e, t) => {
			let n = i.find((t) => Number(t?.number) === Number(e.number)) || i[t] || {};
			return {
				manualFinished: !!n?.manualFinished,
				manualFinishedAt: n?.manualFinishedAt ? String(n.manualFinishedAt) : null,
				manualScorePrevious: n?.manualScorePrevious && typeof n.manualScorePrevious == "object" ? {
					us: Number(n.manualScorePrevious.us) || 0,
					opponent: Number(n.manualScorePrevious.opponent) || 0
				} : null
			};
		}),
		manualFinalResult: n?.manualFinalResult && typeof n.manualFinalResult == "object" ? {
			active: !!n.manualFinalResult.active,
			us: Math.max(0, Number(n.manualFinalResult.us) || 0),
			opponent: Math.max(0, Number(n.manualFinalResult.opponent) || 0),
			savedAt: n.manualFinalResult.savedAt ? String(n.manualFinalResult.savedAt) : null,
			finalizedAt: n.manualFinalResult.finalizedAt ? String(n.manualFinalResult.finalizedAt) : null,
			clearedAt: n.manualFinalResult.clearedAt ? String(n.manualFinalResult.clearedAt) : null
		} : null
	};
}
// src/domain/scout-match-manual-result-runtime.ts
var Ia = /* @__PURE__ */ new WeakMap();
function La(e) {
	let t = Ia.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.52",
		pureOnly: !0,
		normalize: Fa
	});
	return Ia.set(e, n), e.VC_SCOUT_MANUAL_RESULT_20552 ||= n, n;
}
// src/domain/scout-rally-video-bounds.ts
function Ra(e) {
	let t = e;
	return {
		videoStart: t?.videoStart == null ? null : Number(t.videoStart),
		videoEnd: t?.videoEnd == null ? null : Number(t.videoEnd)
	};
}
// src/domain/scout-rally-video-bounds-runtime.ts
var za = /* @__PURE__ */ new WeakMap();
function Ba(e) {
	let t = za.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.53",
		pureOnly: !0,
		normalize: Ra
	});
	return za.set(e, n), e.VC_SCOUT_RALLY_VIDEO_20553 ||= n, n;
}
// src/domain/scout-match-finalization-fields.ts
function Va(e) {
	let t = e;
	return {
		manualSavedAt: t?.manualSavedAt ? String(t.manualSavedAt) : null,
		reopenedAt: t?.reopenedAt ? String(t.reopenedAt) : null,
		finalizedByUser: !!t?.finalizedByUser,
		resultComplete: !!t?.resultComplete,
		resultCompleteAt: t?.resultCompleteAt ? String(t.resultCompleteAt) : null
	};
}
// src/domain/scout-match-finalization-runtime.ts
var Ha = /* @__PURE__ */ new WeakMap();
function Ua(e) {
	let t = Ha.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.54",
		pureOnly: !0,
		normalize: Va
	});
	return Ha.set(e, n), e.VC_SCOUT_MATCH_FINALIZATION_20554 ||= n, n;
}
// src/domain/rally-shadow.ts
var Wa = 40, Ga = [
	"p1",
	"p2",
	"p3",
	"p4",
	"p5",
	"p6"
], Ka = [
	"liveVideoSessionId",
	"liveVideoStart",
	"liveVideoEnd",
	"liveVideoLinkedAt"
], qa = (e, t) => e.us === t.us && e.opponent === t.opponent, Ja = (e, t, n = !1) => Object.freeze({
	operation: e,
	verdict: t.length ? "difference" : n ? "unverified" : "agree",
	areas: Object.freeze(t.length ? [...t] : n ? ["missing-data"] : [])
}), Ya = (n) => t(n.sets).map(e).find((e) => e && Number(e.number) === Number(n.currentSet) && Number.isInteger(Number(n.currentSet))) || null, Xa = (t) => {
	let n = e(t), r = e(n?.ours), i = e(n?.opponent);
	return !!r && !!i && Ga.every((e) => Object.hasOwn(r, e) && Object.hasOwn(i, e));
}, Za = (t, n) => {
	let r = e(t), i = e(n), a = e(r?.ours), o = e(i?.ours), s = e(r?.opponent), c = e(i?.opponent);
	return !!a && !!o && !!s && !!c && Ga.every((e) => Object.is(a[e], o[e]) && Object.is(s[e], c[e]));
};
function Qa(o, s, l) {
	let u = e(o), d = e(s), f = e(l), p = [];
	if (!u || !d || !f) return Ja("point", p, !0);
	let m = a(f);
	if (!m.before || !m.after || !n(f.winner) || !n(f.servingBefore) || !r(f.rotationBefore) || !r(f.opponentRotationBefore)) return Ja("point", p, !0);
	let h = c({
		score: m.before,
		serving: f.servingBefore,
		rotationUs: f.rotationBefore,
		rotationOpponent: f.opponentRotationBefore
	}, f.winner);
	if (h.state !== "projected" || !h.score) return Ja("point", p, !0);
	m.state !== "inconsistent" && qa(h.score, m.after) || p.push("score");
	let g = i({
		us: d.scoreUs,
		opponent: d.scoreOpponent
	}), _ = !g;
	g && !qa(g, m.after) && !p.includes("score") && p.push("score");
	let v = e(u.liveRally);
	v && t(v.actions).length === 0 && !e(v.startSnapshot) && (n(u.servingTeam) && u.servingTeam !== h.serving ? p.push("service") : n(u.servingTeam) || (_ = !0), r(u.rotationNo) && r(u.opponentRotationNo) ? (u.rotationNo !== h.rotationUs || u.opponentRotationNo !== h.rotationOpponent) && p.push("rotation") : _ = !0);
	let y = L(u, m.after);
	y.state === "projected" ? (typeof d.finished == "boolean" && d.finished !== y.setFinished ? p.push("set") : typeof d.finished != "boolean" && (_ = !0), y.setFinished && n(d.winner) && d.winner !== y.setWinner ? p.push("set") : y.setFinished && !n(d.winner) && (_ = !0), y.matchFinished === !0 && u.status !== "finished" && p.push("match")) : _ = !0;
	let b = R(f);
	return (b.lineup === "missing" || b.actionsCaptured === !1) && (_ = !0), Ja("point", [...new Set(p)], _);
}
var $a = (n, r) => {
	let i = t(r.rallies), a = e(i.at(-1)), o = B(n);
	return {
		match: n,
		set: r,
		count: i.length,
		lastId: a?.id,
		lastRally: a,
		expectedUndo: o.state === "projected" ? o.after : null
	};
};
function eo(t, a, o) {
	let s = [], c = e(a.liveRally), l = t.lastRally, u = t.expectedUndo;
	if (!l || !c || !u || l.id === void 0 || c.id !== l.id) return Ja("undo", s, !0);
	let d = i({
		us: o.scoreUs,
		opponent: o.scoreOpponent
	}), f = !d;
	d && !qa(d, u.score) && s.push("score"), n(a.servingTeam) ? a.servingTeam !== u.serving && s.push("service") : f = !0, r(a.rotationNo) && r(a.opponentRotationNo) ? (a.rotationNo !== u.rotationUs || a.opponentRotationNo !== u.rotationOpponent) && s.push("rotation") : f = !0, Array.isArray(l.actions) && Array.isArray(c.actions) ? l.actions.length !== c.actions.length && s.push("actions") : f = !0, Xa(l.lineupBefore) && Xa(a.lineup) ? Za(l.lineupBefore, a.lineup) || s.push("lineup") : f = !0;
	let p = Ka.filter((e) => l[e] !== void 0 && l[e] !== null);
	return p.length && p.some((e) => !Object.is(l[e], c[e])) && s.push("video"), Ja("undo", [...new Set(s)], f);
}
function to() {
	let t = null, n = !1, r = 0, i = 0, a = 0, o = 0, s = 0, c = 0, l = 0, u = [], d = (e) => (r++, e.operation === "point" ? i++ : a++, e.verdict === "agree" ? o++ : e.verdict === "difference" ? s++ : c++, e.verdict !== "agree" && (u.push(e), u.length > Wa && u.shift()), e);
	return Object.freeze({
		observe(r) {
			if (n) return null;
			let i = e(r), a = i && Ya(i);
			if (!i || !a) return t = null, null;
			let o = $a(i, a), s = t;
			return t = o, s ? s.match !== i || s.set !== a ? (l++, null) : o.count === s.count ? null : o.count === s.count + 1 ? d(Qa(i, a, o.lastRally)) : o.count === s.count - 1 ? s.lastId === void 0 || e(i.liveRally)?.id !== s.lastId ? (l++, null) : d(eo(s, i, a)) : (l++, null) : null;
		},
		snapshot: () => Object.freeze({
			version: "20.5.15",
			mode: "passive-last-rally-only",
			readOnly: !0,
			counters: Object.freeze({
				observed: r,
				points: i,
				undos: a,
				agree: o,
				difference: s,
				unverified: c,
				skipped: l
			}),
			recent: Object.freeze([...u]),
			limitations: Object.freeze([
				"Solo compara cambios detectados mientras esta sesión está abierta; no revisa todo el historial.",
				"La comparación se aplaza y no ejecuta ni sustituye los comandos reales.",
				"Una edición manual, cambio de partido o salto de varios rallies no demuestra un error.",
				"No se almacenan códigos, dorsales, jugadores, identificadores de partidos ni enlaces de vídeo.",
				"No confirma la nube ni la sincronización entre dispositivos."
			])
		}),
		clear() {
			r = i = a = o = s = c = l = 0, u.length = 0;
		},
		dispose() {
			n = !0, t = null, u.length = 0;
		}
	});
}
// src/domain/rally-recovery-evidence.ts
var no = Object.freeze([
	"score",
	"service",
	"rotation",
	"set",
	"match",
	"actions",
	"lineup",
	"video"
]), ro = (e) => {
	try {
		return JSON.stringify(e);
	} catch {
		return;
	}
}, io = (n) => t(n.sets).map(e).find((e) => e && Number(e.number) === Number(n.currentSet) && Number.isInteger(Number(n.currentSet))) || null;
function ao(n) {
	try {
		let r = e(n);
		if (!r) return null;
		let i = io(r), a = i && Array.isArray(i.rallies) ? i.rallies : null, o = e(a?.at(-1)), s = e(r.liveRally), c = typeof r.id == "string" && r.id.length > 0 || typeof r.id == "number" && Number.isFinite(r.id) ? ro([r.id, r.currentSet]) : void 0, l = {
			score: i ? ro([i.scoreUs, i.scoreOpponent]) : void 0,
			service: ro(r.servingTeam),
			rotation: ro([r.rotationNo, r.opponentRotationNo]),
			set: i ? ro([r.currentSet, t(r.sets).map((t) => {
				let n = e(t);
				return n ? [
					n.number,
					n.scoreUs,
					n.scoreOpponent,
					n.finished,
					n.winner
				] : null;
			})]) : void 0,
			match: ro(r.status),
			actions: a ? ro([
				a.length,
				o?.id,
				o?.actions,
				s?.id,
				s?.actions
			]) : void 0,
			lineup: ro([
				r.lineup,
				r.baseLineup,
				r.lineupRoles,
				r.libero
			]),
			video: ro([
				o?.liveVideoSessionId,
				o?.liveVideoStart,
				o?.liveVideoEnd,
				o?.liveVideoLinkedAt,
				s?.liveVideoSessionId,
				s?.liveVideoStart,
				s?.liveVideoEnd
			])
		};
		return Object.freeze({
			identity: c,
			fields: Object.freeze(l)
		});
	} catch {
		return null;
	}
}
function oo(e, t) {
	if (!e || !t) return Object.freeze(["missing-data"]);
	let n = [], r = !1;
	for (let i of no) e.fields[i] === void 0 || t.fields[i] === void 0 ? r = !0 : e.fields[i] !== t.fields[i] && n.push(i);
	return r && n.push("missing-data"), Object.freeze(n);
}
function so(e, t) {
	return !!e && !!t && !!e.identity && e.identity === t.identity && no.every((n) => e.fields[n] !== void 0 && t.fields[n] !== void 0 && e.fields[n] === t.fields[n]);
}
function co(e, t, n) {
	return !e || !t || !n || !e.identity || !t.identity || !n.identity || e.identity !== t.identity || e.identity !== n.identity || [...no].some((r) => e.fields[r] === void 0 || t.fields[r] === void 0 || n.fields[r] === void 0) ? "unreadable" : so(e, t) ? so(e, n) ? "unchanged-observed" : "divergent" : so(n, t) ? "durable-after" : so(n, e) ? "durable-before" : "divergent";
}
// src/domain/rally-transaction-pilot.ts
var lo = 40, uo = (e, t) => e.us === t.us && e.opponent === t.opponent, fo = (n) => {
	let r = e(n);
	return r && t(r.sets).map(e).find((e) => e && Number(e.number) === Number(r.currentSet) && Number.isInteger(Number(r.currentSet))) || null;
}, J = (e, t, n = [], r = "not-checked") => Object.freeze({
	operation: e,
	verdict: t,
	areas: Object.freeze([...n]),
	durability: r
}), po = (a, o, s, c, l, u, d) => {
	let f = e(c), p = fo(c);
	if (o.state !== "projected" || !o.after || !f || !p || !l || f !== s || p !== l) return J(a, "unverified", ["missing-data"]);
	let m = t(p.rallies).length;
	if (a === "point") {
		if (m !== d + 1) return J(a, "unverified", ["missing-data"]);
		let e = Qa(f, p, t(p.rallies).at(-1)), n = [...e.areas], r = i({
			us: p.scoreUs,
			opponent: p.scoreOpponent
		});
		return r && !uo(r, o.after.score) && !n.includes("score") && n.push("score"), J("point", n.length ? "difference" : e.verdict, n);
	}
	let h = e(f.liveRally);
	if (m !== d - 1 || !u || u.id === void 0 || h?.id !== u.id) return J("undo", "unverified", ["missing-data"]);
	let g = [], _ = i({
		us: p.scoreUs,
		opponent: p.scoreOpponent
	}), v = !_;
	return _ && !uo(_, o.after.score) && g.push("score"), n(f.servingTeam) ? f.servingTeam !== o.after.serving && g.push("service") : v = !0, r(f.rotationNo) && r(f.opponentRotationNo) ? (f.rotationNo !== o.after.rotationUs || f.opponentRotationNo !== o.after.rotationOpponent) && g.push("rotation") : v = !0, Array.isArray(u.actions) && Array.isArray(h.actions) ? u.actions.length !== h.actions.length && g.push("actions") : v = !0, J("undo", g.length ? "difference" : v ? "unverified" : "agree", g.length ? g : v ? ["missing-data"] : []);
};
function mo(n, r = {}) {
	let i = Promise.resolve(), a = !1, o = r.requireRecoveryAfterNativeFailure === !0, s = r.installedInLiveUI === !0, c = r.requireStableMatchForCommands === !0, l = 0, u = 0, d = o && r.startBlockedForPendingRecovery === !0, f = "not-checked", p = 0, m = 0, h = 0, g = 0, _ = 0, v = 0, y = 0, b = 0, x = 0, S = 0, C = 0, w = 0, T = [], E = (e) => {
		m++, e.verdict === "agree" ? h++ : e.verdict === "difference" ? g++ : e.verdict === "native-rejected" ? v++ : e.verdict === "native-declined" ? y++ : e.verdict === "recovery-blocked" ? S++ : e.verdict === "context-discarded" ? C++ : _++, (e.verdict === "native-rejected" || e.verdict === "native-declined") && (f = e.durability, e.areas.some((e) => e !== "missing-data") && b++, e.areas.includes("missing-data") && x++), e.verdict !== "agree" && (T.push(e), T.length > lo && T.shift());
	}, D = () => {
		try {
			return n.readCurrent();
		} catch {
			return null;
		}
	}, O = () => ao(D()), k = async (e, t) => {
		if (!n.readDurableLocal) return "not-configured";
		try {
			return co(e, t, ao(await n.readDurableLocal()));
		} catch {
			return "unreadable";
		}
	}, A = async (r, i, a, s) => {
		if (c && (l > 0 || s !== u || !a || D() !== a)) return E(J(r, "context-discarded")), !1;
		if (d) throw E(J(r, "recovery-blocked")), Error("Recuperación pendiente: comprueba el partido y el guardado local antes de continuar.");
		let f = D(), p = fo(f), m = t(p?.rallies), h = ao(f), g = m.length, _ = e(m.at(-1)), v = null;
		try {
			v = r === "point" ? re(f, i) : B(f);
		} catch {}
		let y;
		try {
			y = r === "point" ? await n.awardPoint(i) : await n.undoRally();
		} catch (e) {
			o && (d = !0);
			let t = O(), n = await k(h, t);
			throw E(J(r, "native-rejected", oo(h, t), n)), e;
		}
		if (y === !1) {
			o && (d = !0);
			let e = O(), t = await k(h, e);
			return E(J(r, "native-declined", oo(h, e), t)), y;
		}
		try {
			E(v ? po(r, v, f, D(), p, _, g) : J(r, "unverified", ["missing-data"]));
		} catch {
			E(J(r, "unverified", ["missing-data"]));
		}
		return y;
	}, j = (e, t) => {
		if (a) return Promise.reject(/* @__PURE__ */ Error("El piloto ya está desactivado."));
		if (p++, c && l > 0) return E(J(e, "context-discarded")), Promise.resolve(!1);
		w++;
		let n = c ? D() : null, r = u, o = i.then(() => A(e, t, n, r));
		return i = o.then(() => void 0, () => void 0), o.finally(() => {
			w--;
		});
	};
	return Object.freeze({
		readonlyVersion: "20.5.18",
		installedInLiveUI: s,
		awardPoint: (e) => j("point", e),
		undoRally: () => j("undo"),
		report: () => Object.freeze({
			version: "20.5.18",
			mode: "explicit-native-delegation-only",
			installedInLiveUI: s,
			submitted: p,
			completed: m,
			agree: h,
			difference: g,
			unverified: _,
			nativeRejected: v,
			nativeDeclined: y,
			partialMutations: b,
			uninspectedFailures: x,
			blockedCommands: S,
			pending: w,
			contextDiscarded: C,
			selectionPending: l > 0,
			recoveryGuard: Object.freeze({
				enabled: o,
				blocked: d,
				lastEvidence: f
			}),
			recent: Object.freeze([...T])
		}),
		async beginMatchSelection() {
			if (!c || a) return () => {};
			l++, u++, await i;
			let e = !1;
			return () => {
				e || (e = !0, l = Math.max(0, l - 1));
			};
		},
		async resumeAfterVerifiedReload() {
			if (!o || !d || a || w !== 0 || !n.readDurableLocal) return !1;
			try {
				return so(O(), ao(await n.readDurableLocal())) ? (d = !1, !0) : !1;
			} catch {
				return !1;
			}
		},
		disable() {
			a = !0;
		}
	});
}
// src/domain/rally-writer-runtime.ts
var ho = "20.5.55", go = /* @__PURE__ */ new WeakMap();
function _o(e) {
	let t = go.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: ho,
		singleNativeWriter: !0,
		create(e) {
			if (!e || typeof e.readCurrent != "function" || typeof e.awardPoint != "function" || typeof e.undoRally != "function") throw TypeError("El coordinador requiere los escritores nativos originales.");
			return mo(e, {
				installedInLiveUI: !0,
				requireStableMatchForCommands: !0
			});
		}
	});
	go.set(e, n);
	let r = e;
	return r.VC_RALLY_WRITER_20555 ||= n, n;
}
// src/domain/rally-record.ts
var vo = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : null, yo = (e) => {
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
};
function bo(e) {
	let t = vo(e), n = vo(t?.live), r = vo(t?.before);
	return !t || !n || !r ? null : {
		id: n.id,
		setNumber: t.setNumber,
		servingBefore: r.servingBefore,
		rotationBefore: r.rotationBefore,
		opponentRotationBefore: r.opponentRotationBefore,
		lineupBefore: t.lineupBefore,
		baseLineupBefore: t.baseBefore,
		liberoBefore: t.liberoBefore,
		lineupRolesBefore: t.rolesBefore,
		scoreBefore: t.scoreBefore,
		scoreAfter: {
			us: t.scoreUs,
			opponent: t.scoreOpponent
		},
		winner: t.winner === "opponent" ? "opponent" : "ours",
		actions: t.actions,
		startedAt: n.startedAt,
		endedAt: t.endedAt,
		scoutStartMs: Number(n.scoutStartMs) || 0,
		scoutEndMs: t.scoutEndMs
	};
}
function xo(e) {
	let t = vo(e), n = vo(t?.rally);
	return !t || !n ? null : {
		id: n.id,
		actions: t.actions,
		startedAt: n.startedAt,
		scoutStartMs: Number(n.scoutStartMs) || 0,
		startSnapshot: {
			servingBefore: n.servingBefore,
			rotationBefore: n.rotationBefore,
			opponentRotationBefore: n.opponentRotationBefore || 1,
			lineupBefore: t.lineupBefore,
			scoreBefore: t.scoreBefore
		}
	};
}
function So(e, t, n = 0) {
	if (Object.is(e, t)) return !0;
	if (n > 3) return !1;
	let r = vo(e), i = vo(t);
	if (!r || !i || !yo(r) || !yo(i)) return !1;
	let a = Reflect.ownKeys(r), o = Reflect.ownKeys(i);
	return a.length === o.length && a.every((e, t) => {
		if (e !== o[t]) return !1;
		let a = Object.getOwnPropertyDescriptor(r, e), s = Object.getOwnPropertyDescriptor(i, e);
		return !!a && !!s && "value" in a && "value" in s && a.enumerable === s.enumerable && So(a.value, s.value, n + 1);
	});
}
// src/domain/rally-record-runtime.ts
var Co = /* @__PURE__ */ new WeakMap();
function wo(e) {
	let t = Co.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.57",
		pureRecordOnly: !0,
		close: bo,
		restore: xo,
		equivalent: So
	});
	Co.set(e, n);
	let r = e;
	return r.VC_RALLY_RECORDS_20557 ||= n, n;
}
// src/domain/scout-local-save-receipt.ts
var To = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0 ? e : null;
function Eo(e) {
	let t = e?.path === "full-flush" || e?.path === "legacy-backup" ? e.path : "unavailable", n = e?.error === !0 ? "failed" : t === "full-flush" && e.outcome === !0 ? "completed" : t === "full-flush" && e.outcome === !1 ? "pending" : "unverified", r = To(e?.journalFailuresBefore), i = To(e?.journalFailuresAfter);
	return Object.freeze({
		version: "20.5.58",
		local: n,
		journal: r !== null && i !== null && i > r ? "issue-observed" : "not-confirmed",
		cloud: "not-confirmed",
		source: t
	});
}
// src/domain/scout-local-save-receipt-runtime.ts
var Do = /* @__PURE__ */ new WeakMap();
function Oo(e) {
	let t = Do.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.58",
		readOnly: !0,
		classify: Eo
	});
	Do.set(e, n);
	let r = e;
	return r.VC_LOCAL_SAVE_20558 ||= n, n;
}
// src/domain/scout-local-readback.ts
var ko = 6291456, Ao = 2097152, jo = 524288, Mo = "VC-LZW16-1:", Y = (e) => Object.freeze({
	version: "20.5.59",
	state: e,
	scope: "primary-local-only",
	journal: "not-confirmed",
	cloud: "not-confirmed"
});
function No(e) {
	try {
		if (!e || typeof e != "object" || Array.isArray(e)) return null;
		let t = JSON.stringify(e);
		return typeof t == "string" && t.length <= 2097152 ? t : null;
	} catch {
		return null;
	}
}
function Po(e) {
	try {
		if (typeof e?.snapshot != "string" || !e.snapshot || e.snapshot.length > 2097152 || typeof e.teamId != "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(e.teamId) || typeof e.matchId != "string" && typeof e.matchId != "number" || !String(e.matchId).trim()) return Y("unverified");
		if (e.raw == null || e.raw === "") return Y("missing");
		if (typeof e.raw != "string") return Y("invalid");
		let t = e.raw;
		if (t.startsWith(Mo)) {
			if (t.length > 524288) return Y("too-large");
			if (typeof e.unpack != "function") return Y("unverified");
			try {
				t = e.unpack(t);
			} catch {
				return Y("invalid");
			}
			if (typeof t != "string") return Y("invalid");
		}
		if (t.length > 6291456) return Y("too-large");
		let n;
		try {
			n = JSON.parse(t);
		} catch {
			return Y("invalid");
		}
		if (!n || typeof n != "object" || Array.isArray(n)) return Y("invalid");
		let r = n.equiposData;
		if (!r || typeof r != "object" || Array.isArray(r)) return Y("invalid");
		let i = r[e.teamId];
		if (!i || typeof i != "object" || Array.isArray(i)) return Y("missing");
		let a = i.scoutingMatches;
		if (!Array.isArray(a)) return Y("missing");
		let o = a.filter((t) => !!t && typeof t == "object" && String(t.id) === String(e.matchId));
		return o.length === 0 ? Y("missing") : o.length === 1 ? Y(JSON.stringify(o[0]) === e.snapshot ? "matched" : "different") : Y("invalid");
	} catch {
		return Y("unverified");
	}
}
// src/domain/scout-local-readback-runtime.ts
var Fo = /* @__PURE__ */ new WeakMap();
function Io(e) {
	let t = Fo.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.59",
		readOnly: !0,
		capture: No,
		verify: Po
	});
	Fo.set(e, n);
	let r = e;
	return r.VC_LOCAL_READBACK_20559 ||= n, n;
}
// src/domain/scout-indexed-journal.ts
function Lo(e) {
	return !e || !e.db || typeof e.db.transaction != "function" || typeof e.fullStore != "string" || !e.fullStore || typeof e.liveStore != "string" || !e.liveStore || e.fullStore === e.liveStore || typeof e.key != "string" || !e.key || !e.payload || typeof e.payload != "object" || Array.isArray(e.payload) || e.payload.key !== e.key || e.mode !== "checkpoint" && e.mode !== "action-delta" || e.mode === "action-delta" && typeof e.captureAnchor != "function" ? Promise.reject(/* @__PURE__ */ Error("Contrato del diario IndexedDB no disponible")) : new Promise((t, n) => {
		let r;
		try {
			r = e.db.transaction([e.fullStore, e.liveStore], "readwrite");
		} catch (e) {
			n(e);
			return;
		}
		let i = !1, a = (e) => {
			i || (i = !0, n(e || /* @__PURE__ */ Error("Transacción IndexedDB cancelada")));
		}, o = (e) => {
			try {
				r.abort();
			} catch {}
			a(e);
		};
		r.oncomplete = () => {
			i || (i = !0, t(!0));
		}, r.onerror = () => a(r.error || /* @__PURE__ */ Error("Error de transacción IndexedDB")), r.onabort = () => a(r.error || /* @__PURE__ */ Error("Transacción IndexedDB abortada"));
		try {
			let t = r.objectStore(e.fullStore), n = r.objectStore(e.liveStore);
			if (e.mode === "checkpoint") {
				t.put(e.payload), n.delete(e.key);
				return;
			}
			let i = t.get(e.key);
			i.onsuccess = () => {
				try {
					let r = i.result;
					if (!r?.match) {
						let r = e.captureAnchor();
						if (!r || typeof r.savedAt != "string") throw Error("Base de rally no disponible");
						let i = {
							...e.payload,
							savedAt: r.savedAt,
							liveRally: r.liveRally,
							currentSet: r.currentSet,
							status: r.status
						};
						t.put({
							...i,
							reason: "initial-action-anchor",
							match: r.match
						}), n.put(i);
						return;
					}
					if (Date.parse(String(r.savedAt || 0)) > Date.parse(String(e.payload.savedAt))) return;
					let a = n.get(e.key);
					a.onsuccess = () => {
						try {
							let t = a.result;
							(!t || Date.parse(String(t.savedAt || 0)) <= Date.parse(String(e.payload.savedAt))) && n.put(e.payload);
						} catch (e) {
							o(e);
						}
					}, a.onerror = () => o(a.error || /* @__PURE__ */ Error("No se pudo leer el rally pendiente"));
				} catch (e) {
					o(e);
				}
			}, i.onerror = () => o(i.error || /* @__PURE__ */ Error("No se pudo leer el checkpoint"));
		} catch (e) {
			o(e);
		}
	});
}
// src/domain/scout-indexed-journal-runtime.ts
var Ro = /* @__PURE__ */ new WeakMap();
function zo(e) {
	let t = Ro.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.60",
		ownsDatabase: !1,
		usesExistingStores: !0,
		write: Lo
	});
	Ro.set(e, n);
	let r = e;
	return r.VC_SCOUT_INDEXED_JOURNAL_20560 ||= n, n;
}
// src/domain/club-local-store.ts
var Bo = "VC-LZW16-1:", Vo = (e) => {
	let t = e && typeof e == "object" ? e : {};
	return t.name === "QuotaExceededError" || t.code === 22 || t.code === 1014;
};
function Ho(e) {
	if (!e || !e.storage || typeof e.storage.getItem != "function" || typeof e.storage.setItem != "function" || typeof e.key != "string" || !e.key || typeof e.raw != "string" || typeof e.pack != "function" || typeof e.unpack != "function") throw Error("Guardado local no disponible");
	let t = e.storage.getItem(e.key);
	if (!e.compactActive && !(t || "").startsWith(Bo)) try {
		return e.storage.setItem(e.key, e.raw), "normal";
	} catch (e) {
		if (!Vo(e)) throw e;
	}
	let n = e.pack(e.raw);
	if (n.length >= e.raw.length) throw Error("No cabe el estado local ni comprimido. Exporta una copia, no borres datos.");
	if (e.unpack(n) !== e.raw) throw Error("La comprobación de integridad del estado comprimido ha fallado");
	try {
		e.storage.setItem(e.key, n);
	} catch (e) {
		throw Vo(e) ? Error("Almacenamiento local lleno incluso en formato compacto. La importación se ha cancelado sin eliminar tus datos; exporta una copia de seguridad y avisa del error.") : e;
	}
	if (e.storage.getItem(e.key) !== n) throw Error("No se pudo verificar el almacenamiento local");
	return "compacto";
}
// src/domain/club-local-store-runtime.ts
var Uo = /* @__PURE__ */ new WeakMap();
function Wo(e) {
	let t = Uo.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.61",
		usesExistingKey: !0,
		keepsNativeCodec: !0,
		write: Ho
	});
	Uo.set(e, n);
	let r = e;
	return r.VC_CLUB_LOCAL_STORE_20561 ||= n, n;
}
// src/domain/club-snapshot.ts
var Go = (e, t) => {
	let n = JSON.stringify(e);
	if (typeof n != "string") throw Error(`No se pudo serializar ${t}`);
	return n;
};
function Ko(e) {
	if (!e || typeof e.updatedAt != "string") throw Error("Instantánea del club no válida");
	let t = Go(e.bibliotecaCompartida, "la biblioteca"), n = Go(e.equiposData, "los equipos"), r = Go(e.updatedAt, "la fecha");
	return Object.freeze({
		raw: `{"version":5.8,"bibliotecaCompartida":${t},"bibliotecaVersion":1,"bibliotecaUpdatedAt":${r},"equiposData":${n}}`,
		libraryEntriesJSON: t
	});
}
function qo(e) {
	if (!e || !e.snapshot || typeof e.snapshot.libraryEntriesJSON != "string" || typeof e.updatedAt != "string" || !Number.isSafeInteger(e.total) || e.total < 0) throw Error("Copia de biblioteca no válida");
	return `{"version":1,"updatedAt":${Go(e.updatedAt, "la fecha de biblioteca")},"total":${e.total},"ejercicios":${e.snapshot.libraryEntriesJSON}}`;
}
// src/domain/club-snapshot-runtime.ts
var Jo = /* @__PURE__ */ new WeakMap();
function Yo(e) {
	let t = Jo.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.62",
		usesExistingPayload: !0,
		serialize: Ko,
		serializeLibrary: qo
	});
	Jo.set(e, n);
	let r = e;
	return r.VC_CLUB_SNAPSHOT_20562 ||= n, n;
}
// src/state/club-partitions.ts
var Xo = [
	"players",
	"trainings",
	"seasons"
], Zo = 5e6, Qo = Object.freeze({
	players: ["jugadores"],
	trainings: [
		"sesionActual",
		"meta",
		"historial",
		"planificacion",
		"plantillas"
	],
	seasons: [
		"temporada",
		"temporadas",
		"temporadaActual",
		"season",
		"seasonName"
	]
}), $o = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function X(e, t) {
	if (!$o(e) || !t || typeof t != "string" || t.length > 128) throw Error("Estado de equipos o revisión no disponible");
	let n = Object.keys(e).sort();
	if (!n.length || n.length > 100) throw Error("Número de equipos no admitido en el piloto");
	let r = {
		players: [],
		trainings: [],
		seasons: []
	}, i = 0;
	for (let a of n) {
		let n = e[a];
		if (!$o(n)) throw Error("Registro de equipo no compatible con el piloto");
		for (let e of Xo) {
			let o = {};
			for (let t of Qo[e]) Object.hasOwn(n, t) && (o[t] = n[t]);
			let s = JSON.stringify(o);
			if (typeof s != "string") throw Error("No se pudo convertir la partición a JSON");
			if (i += s.length, i > 5e6) throw Error("El piloto supera el límite local de 5 millones de caracteres");
			r[e].push(Object.freeze({
				teamId: a,
				revision: t,
				dataJson: s
			}));
		}
	}
	for (let e of Xo) Object.freeze(r[e]);
	return Object.freeze({
		schema: 1,
		revision: t,
		teamIds: Object.freeze(n),
		rows: Object.freeze(r),
		totalChars: i
	});
}
function es(e, t) {
	if (e.teamIds.length !== t.teamIds.length) return !1;
	for (let n = 0; n < e.teamIds.length; n++) if (e.teamIds[n] !== t.teamIds[n]) return !1;
	for (let n of Xo) {
		if (e.rows[n].length !== t.rows[n].length) return !1;
		for (let r = 0; r < e.rows[n].length; r++) {
			let i = e.rows[n][r], a = t.rows[n][r];
			if (i.teamId !== a.teamId || i.dataJson !== a.dataJson) return !1;
		}
	}
	return !0;
}
// src/state/club-entity-plan.ts
var Z = [
	"playerEntities",
	"trainingEntities",
	"seasonEntities"
], ts = 2e4, ns = (e) => !!e && typeof e == "object" && !Array.isArray(e), rs = (e, t) => Object.prototype.hasOwnProperty.call(e, t), is = (e) => {
	if (!ns(e)) return null;
	for (let t of [
		"id",
		"uuid",
		"_id"
	]) {
		let n = e[t];
		if (typeof n == "string" && n.trim() || typeof n == "number" && Number.isSafeInteger(n)) return String(n).trim();
	}
	return null;
}, as = (e, t, n, r) => JSON.stringify([
	e,
	t,
	n,
	r
]);
function os(e, t) {
	if (!ns(e) || typeof t != "string" || !t || t.length > 128) throw Error("Datos de club o revisión no válidos");
	let n = Object.keys(e).sort();
	if (!n.length || n.length > 100) throw Error("Número de equipos no válido");
	let r = {
		playerEntities: [],
		trainingEntities: [],
		seasonEntities: []
	}, i = 0, a = 0, o = 0, s = 0, c = 0, l = (e, t, n, i, a) => {
		let l = JSON.stringify(a);
		if (typeof l != "string") o++;
		else {
			if (++c > 2e4) throw Error("Demasiadas entidades para el piloto");
			if (s += l.length, s > 5e6) throw Error("El piloto de entidades supera el límite local");
			r[e].push(Object.freeze({
				key: as(e, t, n, i),
				teamId: t,
				collection: n,
				dataJson: l
			}));
		}
	}, u = (e, t, n) => {
		if (!rs(e, t)) return;
		let r = e[t];
		if (!Array.isArray(r)) {
			o++;
			return;
		}
		let s = r.map((e) => is(e)), c = /* @__PURE__ */ new Map();
		for (let e of s) e !== null && c.set(e, (c.get(e) || 0) + 1);
		for (let e = 0; e < r.length; e++) {
			let o = s[e];
			o === null ? i++ : (c.get(o) || 0) > 1 ? a++ : l(n, d, t, o, r[e]);
		}
	}, d = "";
	for (d of n) {
		let t = e[d];
		if (!ns(t)) throw Error("Registro de equipo incompatible");
		u(t, "jugadores", "playerEntities");
		for (let e of [
			"historial",
			"planificacion",
			"plantillas",
			"sesionActual"
		]) u(t, e, "trainingEntities");
		rs(t, "meta") && l("trainingEntities", d, "meta", "singleton", t.meta);
		for (let e of [
			"temporada",
			"temporadaActual",
			"season",
			"seasonName"
		]) rs(t, e) && l("seasonEntities", d, e, "singleton", t[e]);
		if (rs(t, "temporadas")) {
			let e = t.temporadas;
			if (!Array.isArray(e)) o++;
			else {
				let t = e.map((e) => typeof e == "string" ? e.trim() : is(e)), n = /* @__PURE__ */ new Map();
				for (let e of t) e && n.set(e, (n.get(e) || 0) + 1);
				let r = 0;
				for (let o of e) {
					let e = t[r++];
					e ? (n.get(e) || 0) > 1 ? a++ : l("seasonEntities", d, "temporadas", e, o) : i++;
				}
			}
		}
	}
	for (let e of Z) r[e].sort((e, t) => e.key.localeCompare(t.key)), Object.freeze(r[e]);
	let f = Object.create(null);
	for (let t of n) {
		let n = e[t], r = Object.create(null), i = [
			"jugadores",
			"historial",
			"planificacion",
			"plantillas",
			"sesionActual",
			"meta",
			"temporada",
			"temporadas",
			"temporadaActual",
			"season",
			"seasonName"
		].filter((e) => rs(n, e));
		for (let e of [
			"jugadores",
			"historial",
			"planificacion",
			"plantillas",
			"sesionActual",
			"temporadas"
		]) {
			let i = n[e];
			if (!rs(n, e) || !Array.isArray(i)) continue;
			let a = e === "jugadores" ? "playerEntities" : e === "temporadas" ? "seasonEntities" : "trainingEntities";
			r[e] = Object.freeze(i.map((n) => {
				let r = e === "temporadas" && typeof n == "string" ? n.trim() : is(n);
				return r === null ? "" : as(a, t, e, r);
			}));
		}
		Object.freeze(r), Object.defineProperty(f, t, {
			value: Object.freeze({
				fields: Object.freeze(i),
				arrays: r
			}),
			enumerable: !0
		});
	}
	return Object.freeze(f), Object.freeze({
		schema: 2,
		revision: t,
		teamIds: Object.freeze(n),
		rows: Object.freeze(r),
		layout: f,
		missingIds: i,
		duplicatedIds: a,
		invalidRecords: o,
		totalChars: s,
		complete: i + a + o === 0
	});
}
function ss(e, t) {
	if (e.teamIds.length !== t.teamIds.length || e.missingIds !== t.missingIds || e.duplicatedIds !== t.duplicatedIds || e.invalidRecords !== t.invalidRecords) return !1;
	for (let n = 0; n < e.teamIds.length; n++) if (e.teamIds[n] !== t.teamIds[n]) return !1;
	for (let n of Z) {
		if (e.rows[n].length !== t.rows[n].length) return !1;
		for (let r = 0; r < e.rows[n].length; r++) {
			let i = e.rows[n][r], a = t.rows[n][r];
			if (i.key !== a.key || i.dataJson !== a.dataJson) return !1;
		}
	}
	return JSON.stringify(e.layout) === JSON.stringify(t.layout);
}
// src/state/club-repository.ts
var cs = "VolleyCoachClubPartitionsV2063", ls = "metadata", us = [...Xo, ls], ds = [
	...us,
	...Z,
	"entityManifest"
];
function fs(e) {
	return new Promise((t, n) => {
		let r = !1, i = (e) => {
			r || (r = !0, n(e || Error("No se pudo abrir el piloto local")));
		}, a;
		try {
			a = e.open(cs, 2);
		} catch (e) {
			i(e);
			return;
		}
		a.onupgradeneeded = () => {
			try {
				for (let e of ds) a.result.objectStoreNames.contains(e) || a.result.createObjectStore(e, { keyPath: e === ls || e === "entityManifest" || Z.includes(e) ? "key" : "teamId" });
			} catch (e) {
				try {
					a.transaction?.abort();
				} catch {}
				i(e);
			}
		}, a.onsuccess = () => {
			let e = a.result;
			if (r) e.close();
			else {
				for (let t of ds) if (!e.objectStoreNames.contains(t)) {
					e.close(), i(Error("Falta una colección en el repositorio piloto"));
					return;
				}
				r = !0, t(e);
			}
		}, a.onerror = () => i(a.error), a.onblocked = () => i(Error("Otra pestaña impide abrir el repositorio piloto"));
	});
}
function ps(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction([...us], "readwrite");
		} catch (e) {
			r(e);
			return;
		}
		let a = !1, o = (e) => {
			a || (a = !0, r(e || Error("Transacción de réplica cancelada")));
		};
		i.oncomplete = () => {
			a || (a = !0, n());
		}, i.onerror = () => o(i.error), i.onabort = () => o(i.error);
		try {
			for (let e of Xo) {
				let n = i.objectStore(e);
				for (let r of t.rows[e]) n.put(r);
			}
			i.objectStore(ls).put({
				key: "current",
				schema: 1,
				revision: t.revision,
				teamIds: [...t.teamIds],
				totalChars: t.totalChars
			});
		} catch (e) {
			try {
				i.abort();
			} catch {}
			o(e);
		}
	});
}
function ms(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction([...us], "readonly");
		} catch (e) {
			r(e);
			return;
		}
		let a = !1, o = !1, s = 0, c = (e) => {
			o || (o = !0, r(e || Error("Fallo de lectura del repositorio piloto")));
		}, l = (e, t) => {
			s++, e.onsuccess = () => {
				try {
					t(e.result) || (a = !0);
				} catch {
					a = !0;
				}
			}, e.onerror = () => {
				a = !0;
			};
		};
		i.oncomplete = () => {
			o || (o = !0, a || s !== 1 + t.teamIds.length * Xo.length ? r(Error("La réplica no coincide con la instantánea original")) : n(Object.freeze({
				status: "verified",
				revision: t.revision,
				teamCount: t.teamIds.length,
				recordCount: t.teamIds.length * Xo.length,
				totalChars: t.totalChars,
				authoritative: !1
			})));
		}, i.onerror = () => c(i.error), i.onabort = () => c(i.error);
		try {
			l(i.objectStore(ls).get("current"), (e) => e?.key === "current" && e.schema === 1 && e.revision === t.revision && e.totalChars === t.totalChars && Array.isArray(e.teamIds) && JSON.stringify(e.teamIds) === JSON.stringify(t.teamIds));
			for (let e of Xo) {
				let n = t.rows[e];
				for (let r of n) l(i.objectStore(e).get(r.teamId), (e) => e?.teamId === r.teamId && e.revision === t.revision && e.dataJson === r.dataJson);
			}
		} catch (e) {
			try {
				i.abort();
			} catch {}
			c(e);
		}
	});
}
async function hs(e) {
	if (!e?.factory || typeof e.factory.open != "function" || !e.plan || e.plan.schema !== 1 || !e.plan.teamIds?.length) throw Error("Repositorio piloto no disponible");
	let t = await fs(e.factory);
	try {
		return await ps(t, e.plan), await ms(t, e.plan);
	} finally {
		t.close();
	}
}
function gs(e) {
	return !e || typeof e.deleteDatabase != "function" ? Promise.reject(Error("Limpieza del repositorio piloto no disponible")) : new Promise((t, n) => {
		let r = !1, i, a = (e) => {
			r || (r = !0, n(e || Error("No se ha podido borrar la réplica de prueba")));
		};
		try {
			i = e.deleteDatabase(cs);
		} catch (e) {
			a(e);
			return;
		}
		i.onsuccess = () => {
			r || (r = !0, t(!0));
		}, i.onerror = () => a(i.error), i.onblocked = () => a(Error("Cierra las otras pestañas para eliminar la réplica piloto"));
	});
}
// src/state/club-repository-runtime.ts
var _s = /* @__PURE__ */ new WeakMap(), vs = 0, ys = () => `pilot-${Date.now().toString(36)}-${(++vs).toString(36)}`;
function bs(e) {
	let t = _s.get(e);
	if (t) return t;
	let n = e.document, r = n?.getElementById("vc20563-run-pilot"), i = n?.getElementById("vc20563-pilot-status"), a = n?.getElementById("vc20563-remove-pilot");
	if (!r || !a || !i) return null;
	let o = !1, s = !1, c = typeof e.indexedDB?.open == "function", l = (e) => {
		s || (i.textContent = e);
	};
	r.disabled = !c, a.disabled = !c, l(c ? "Sin ejecutar. El piloto no modifica los datos originales ni la nube." : "IndexedDB no está disponible en este navegador. No se han modificado datos.");
	let u = async () => {
		if (s || o || !c) throw Error("Piloto ocupado o no disponible");
		o = !0, r.disabled = !0, a.disabled = !0, l("Preparando copia local de prueba. No cierres esta pestaña hasta ver el resultado.");
		try {
			let t = e.VC_V1917_TEAM_STATE?.(), n = X(t, ys()), r = await hs({
				factory: e.indexedDB,
				plan: n
			});
			return es(n, X(e.VC_V1917_TEAM_STATE?.(), ys())) ? l(`Réplica piloto verificada: ${r.teamCount} equipos, ${r.recordCount} registros y ${r.totalChars.toLocaleString("es-ES")} caracteres. El guardado principal sigue intacto.`) : l("Réplica de prueba comprobada, pero los datos han cambiado durante la operación. Repite la prueba."), r;
		} catch (e) {
			throw l("No se ha podido verificar la réplica. El guardado habitual sigue funcionando; no borres datos."), e;
		} finally {
			o = !1, s || (r.disabled = !c, a.disabled = !c);
		}
	}, d = () => {
		u().catch(() => {});
	}, f = async () => {
		if (s || o || !c) throw Error("Limpieza piloto no disponible");
		o = !0, r.disabled = !0, a.disabled = !0, l("Eliminando únicamente las colecciones piloto de V20.5.63/V20.5.64…");
		try {
			return await gs(e.indexedDB), l("Réplica piloto eliminada. Los datos originales del club siguen intactos."), !0;
		} catch (e) {
			throw l("La eliminación no se ha confirmado. Si otra pestaña la bloquea, podría completarse más tarde. Comprueba el estado antes de reintentar."), e;
		} finally {
			o = !1, s || (r.disabled = !c, a.disabled = !c);
		}
	}, p = () => {
		e.confirm("¿Eliminar únicamente los repositorios piloto de V20.5.63 y V20.5.64? El club original y la nube no se modificarán.") && f().catch(() => {});
	};
	r.addEventListener("click", d), a.addEventListener("click", p);
	let m = Object.freeze({
		VERSION: "20.5.63",
		authoritative: !1,
		manualOnly: !0,
		run: u,
		removeReplica: f,
		dispose() {
			s || (s = !0, r.removeEventListener("click", d), a.removeEventListener("click", p), r.disabled = !0, a.disabled = !0, _s.delete(e), e.VC_CLUB_PILOT_20563 === m && delete e.VC_CLUB_PILOT_20563);
		}
	});
	return e.VC_CLUB_PILOT_20563 = m, _s.set(e, m), m;
}
// src/state/club-entity-repository.ts
var xs = "entityManifest", Ss = [...Z, xs], Cs = (e) => ({
	playerEntities: e.rows.playerEntities.map((e) => e.key),
	trainingEntities: e.rows.trainingEntities.map((e) => e.key),
	seasonEntities: e.rows.seasonEntities.map((e) => e.key)
}), ws = (e) => !!e && typeof e == "object" && e.schema === 2;
async function Ts(e, t) {
	let n = Cs(t), r = [], i = 0, a = 0, o = 0, s = 0;
	return await new Promise((c, l) => {
		let u;
		try {
			u = e.transaction(Ss, "readwrite");
		} catch (e) {
			l(e);
			return;
		}
		let d = !1, f = (e) => {
			d || (d = !0, l(e || Error("La escritura parcial se ha cancelado")));
		}, p = (e) => {
			try {
				u.abort();
			} catch {}
			f(e);
		};
		u.oncomplete = () => {
			d || (d = !0, c());
		}, u.onerror = () => f(u.error), u.onabort = () => f(u.error);
		try {
			let e = u.objectStore(xs), c = e.get("current");
			c.onsuccess = () => {
				try {
					if (c.result !== void 0 && !ws(c.result)) throw Error("Catálogo piloto incompatible");
					let l = ws(c.result) ? c.result : null;
					for (let e of Z) {
						let c = u.objectStore(e), d = new Set(n[e]), f = l?.keys?.[e];
						if (f !== void 0 && !Array.isArray(f)) throw Error("Catálogo piloto anterior no válido");
						for (let t of f || []) {
							if (typeof t != "string") throw Error("Clave piloto no válida");
							d.has(t) || (c.delete(t), r.push({
								store: e,
								key: t
							}), s++);
						}
						for (let n of t.rows[e]) {
							let e = c.get(n.key);
							e.onsuccess = () => {
								try {
									let t = e.result;
									if (t?.dataJson === n.dataJson && t?.teamId === n.teamId && t?.collection === n.collection) {
										o++;
										return;
									}
									t ? a++ : i++, c.put(n);
								} catch (e) {
									p(e);
								}
							}, e.onerror = () => p(e.error || Error("Entidad no legible"));
						}
					}
					e.put({
						key: "current",
						schema: 2,
						revision: t.revision,
						keys: n,
						layout: t.layout,
						teamIds: [...t.teamIds],
						totalChars: t.totalChars,
						pendingIds: t.missingIds + t.duplicatedIds + t.invalidRecords
					});
				} catch (e) {
					p(e);
				}
			}, c.onerror = () => p(c.error || Error("Catálogo no legible"));
		} catch (e) {
			p(e);
		}
	}), {
		keys: n,
		deleted: r,
		added: i,
		changed: a,
		unchanged: o,
		removed: s
	};
}
async function Es(e, t, n) {
	return new Promise((r, i) => {
		let a;
		try {
			a = e.transaction(Ss, "readonly");
		} catch (e) {
			i(e);
			return;
		}
		let o = !1, s = !1, c = (e) => {
			s || (s = !0, i(e || Error("Fallo al leer las entidades")));
		}, l = (e, t) => {
			e.onsuccess = () => {
				try {
					t(e.result) || (o = !0);
				} catch {
					o = !0;
				}
			}, e.onerror = () => {
				o = !0;
			};
		};
		a.oncomplete = () => {
			s || (s = !0, o ? i(Error("Las entidades guardadas no coinciden con el origen")) : r(Object.freeze({
				status: "verified",
				authoritative: !1,
				partial: !t.complete,
				entities: Z.reduce((e, n) => e + t.rows[n].length, 0),
				added: n.added,
				changed: n.changed,
				unchanged: n.unchanged,
				removed: n.removed,
				pendingIds: t.missingIds + t.duplicatedIds + t.invalidRecords
			})));
		}, a.onerror = () => c(a.error), a.onabort = () => c(a.error);
		try {
			let e = n.keys;
			l(a.objectStore(xs).get("current"), (n) => n?.schema === 2 && n?.revision === t.revision && n?.totalChars === t.totalChars && JSON.stringify(n?.keys) === JSON.stringify(e) && JSON.stringify(n?.layout) === JSON.stringify(t.layout) && JSON.stringify(n?.teamIds) === JSON.stringify(t.teamIds));
			for (let e of Z) {
				let n = a.objectStore(e);
				for (let r of t.rows[e]) l(n.get(r.key), (e) => e?.key === r.key && e?.teamId === r.teamId && e?.collection === r.collection && e?.dataJson === r.dataJson);
			}
			for (let e of n.deleted) l(a.objectStore(e.store).get(e.key), (e) => e === void 0);
		} catch (e) {
			try {
				a.abort();
			} catch {}
			c(e);
		}
	});
}
async function Ds(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 2) throw Error("Plan de entidades no disponible");
	let t = await fs(e.factory);
	try {
		let n = await Ts(t, e.plan);
		return await Es(t, e.plan, n);
	} finally {
		t.close();
	}
}
// src/state/club-entity-runtime.ts
var Os = /* @__PURE__ */ new WeakMap(), ks = 0, As = () => `entities-${Date.now().toString(36)}-${(++ks).toString(36)}`;
function js(e) {
	let t = e.document, n = t?.getElementById("vc20564-inspect-ids"), r = t?.getElementById("vc20564-run-delta"), i = t?.getElementById("vc20564-entity-status");
	if (!n || !r || !i) return null;
	let a = Os.get(e);
	if (a) return a;
	let o = !1, s = !1, c = typeof e.indexedDB?.open == "function", l = (e) => {
		s || (i.textContent = e);
	};
	n.disabled = !1, r.disabled = !c, l(c ? "Todavía no se han analizado los IDs. Ningún cambio se aplica automáticamente." : "Puedes analizar los IDs, pero este navegador no permite ensayar el repositorio.");
	let u = () => os(e.VC_V1917_TEAM_STATE?.(), As()), d = () => {
		try {
			let e = u(), t = e.rows.playerEntities.length + e.rows.trainingEntities.length + e.rows.seasonEntities.length;
			return l(`IDs revisados: ${t} entidades aptas y ${e.missingIds + e.duplicatedIds + e.invalidRecords} registros pendientes. ${e.complete ? "Cobertura completa del piloto." : "Cobertura parcial; no se migrarán los registros sin ID."}`), e;
		} catch (e) {
			throw l("No se pudo revisar el estado. Abre un equipo y vuelve a intentarlo."), e;
		}
	}, f = async () => {
		if (s || o || !c) throw Error("Piloto incremental ocupado o no disponible");
		o = !0, r.disabled = !0, n.disabled = !0, l("Comparando los registros individuales. No cierres la pestaña hasta el resultado.");
		try {
			let t = X(e.VC_V1917_TEAM_STATE?.(), As()), n = u(), r = await Ds({
				factory: e.indexedDB,
				plan: n
			}), i = u(), a = X(e.VC_V1917_TEAM_STATE?.(), As());
			if (!ss(n, i) || !es(t, a)) l("La escritura piloto se verificó, pero el club cambió durante la prueba. Repite la comparación.");
			else {
				let e = `${r.added} nuevos, ${r.changed} actualizados, ${r.unchanged} sin cambios, ${r.removed} retirados de la réplica.`;
				l(r.partial ? `Piloto parcial verificado: ${e} ${r.pendingIds} registros no migrados por falta o conflicto de ID.` : `Piloto incremental verificado: ${e} El guardado original sigue intacto.`);
			}
			return r;
		} catch (e) {
			throw l("La prueba incremental no se pudo verificar. El club original sigue siendo la fuente principal."), e;
		} finally {
			o = !1, s || (n.disabled = !1, r.disabled = !c);
		}
	}, p = () => {
		try {
			d();
		} catch {}
	}, m = () => {
		f().catch(() => {});
	};
	n.addEventListener("click", p), r.addEventListener("click", m);
	let h = Object.freeze({
		VERSION: "20.5.64",
		manualOnly: !0,
		authoritative: !1,
		inspect: u,
		run: f,
		dispose() {
			s || (s = !0, n.removeEventListener("click", p), r.removeEventListener("click", m), n.disabled = !0, r.disabled = !0, Os.delete(e), e.VC_CLUB_ENTITY_20564 === h && delete e.VC_CLUB_ENTITY_20564);
		}
	});
	return e.VC_CLUB_ENTITY_20564 = h, Os.set(e, h), h;
}
// src/state/club-recovery.ts
var Ms = "entityManifest", Ns = [...Z, Ms];
function Ps(e) {
	return new Promise((t, n) => {
		let r, i = !1, a = !1, o = (e) => {
			a || (a = !0, n(e || Error("No se pudo abrir la copia piloto")));
		};
		try {
			r = e.open(cs);
		} catch (e) {
			o(e);
			return;
		}
		r.onupgradeneeded = () => {
			i = !0;
			try {
				r.transaction?.abort();
			} catch (e) {
				o(e);
			}
		}, r.onsuccess = () => {
			let e = r.result;
			a ? e.close() : i ? (e.close(), a = !0, t(null)) : Ns.some((t) => !e.objectStoreNames.contains(t)) ? (e.close(), o(Error("Esquema anterior: aún no hay repositorios de entidades"))) : (a = !0, t(e));
		}, r.onerror = () => {
			i && !a ? (a = !0, t(null)) : o(r.error);
		}, r.onblocked = () => o(Error("Otra pestaña bloquea la comprobación del piloto"));
	});
}
function Fs(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction([...Z, Ms], "readonly");
		} catch (e) {
			r(e);
			return;
		}
		let a = !1, o = !1, s = !1, c = 0, l = (e) => {
			a || (a = !0, r(e || Error("No se pudo comprobar la recuperación local")));
		};
		i.onerror = () => l(i.error), i.onabort = () => l(i.error), i.oncomplete = () => {
			a || (a = !0, n(Object.freeze({
				status: o ? "missing" : s ? "different" : "verified",
				readOnly: !0,
				authoritative: !1,
				records: c,
				pendingIds: t.missingIds + t.duplicatedIds + t.invalidRecords,
				partial: !t.complete
			})));
		};
		try {
			let e = i.objectStore(Ms).get("current");
			e.onsuccess = () => {
				try {
					let n = e.result;
					if (!n) {
						o = !0;
						return;
					}
					let r = Object.fromEntries(Z.map((e) => [e, t.rows[e].map((e) => e.key)]));
					(n.schema !== 2 || n.totalChars !== t.totalChars || n.pendingIds !== t.missingIds + t.duplicatedIds + t.invalidRecords || JSON.stringify(n.teamIds) !== JSON.stringify(t.teamIds) || JSON.stringify(n.keys) !== JSON.stringify(r)) && (s = !0);
					for (let e of Z) {
						let n = i.objectStore(e);
						for (let r of t.rows[e]) {
							let e = n.get(r.key);
							c++, e.onsuccess = () => {
								let t = e.result;
								(t?.key !== r.key || t?.teamId !== r.teamId || t?.collection !== r.collection || t?.dataJson !== r.dataJson) && (s = !0);
							}, e.onerror = () => {
								s = !0;
							};
						}
					}
				} catch (e) {
					try {
						i.abort();
					} catch {}
					l(e);
				}
			}, e.onerror = () => {
				try {
					i.abort();
				} catch {}
				l(e.error);
			};
		} catch (e) {
			try {
				i.abort();
			} catch {}
			l(e);
		}
	});
}
async function Is(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 2) throw Error("Comprobación de recuperación no disponible");
	let t = await Ps(e.factory);
	if (!t) return Object.freeze({
		status: "missing",
		readOnly: !0,
		authoritative: !1,
		records: 0,
		pendingIds: e.plan.missingIds + e.plan.duplicatedIds + e.plan.invalidRecords,
		partial: !e.plan.complete
	});
	try {
		return await Fs(t, e.plan);
	} finally {
		t.close();
	}
}
// src/state/club-id-migration.ts
var Ls = [
	"jugadores",
	"historial",
	"planificacion",
	"plantillas",
	"sesionActual",
	"temporadas"
], Rs = [
	"meta",
	"temporada",
	"temporadaActual",
	"season",
	"seasonName"
], zs = 500, Bs = (e) => !!e && typeof e == "object" && !Array.isArray(e), Vs = (e, t) => Object.prototype.hasOwnProperty.call(e, t), Hs = (e) => {
	if (!Bs(e)) return null;
	for (let t of [
		"id",
		"uuid",
		"_id"
	]) {
		let n = e[t];
		if (typeof n == "string" && n.trim() || typeof n == "number" && Number.isSafeInteger(n)) return String(n).trim();
	}
	return null;
};
function Us(e, t) {
	if (!Bs(e) || typeof t != "function") throw Error("Club o generador de IDs no disponible");
	let n = [], r = /* @__PURE__ */ new Set(), i = 0, a = 0, o = 0;
	for (let s of Object.keys(e).sort()) {
		let c = e[s];
		if (!Bs(c)) throw Error("Equipo histórico no compatible");
		for (let e of Ls) {
			if (!Vs(c, e)) continue;
			let l = c[e];
			if (!Array.isArray(l)) {
				a++;
				continue;
			}
			let u = l.map((t) => e === "temporadas" && typeof t == "string" ? t.trim() : Hs(t)), d = /* @__PURE__ */ new Map();
			for (let e of u) e && d.set(e, (d.get(e) || 0) + 1);
			for (let c = 0; c < l.length; c++) {
				let f = l[c], p = u[c];
				if (p) {
					(d.get(p) || 0) > 1 ? i++ : o++;
					continue;
				}
				if (!Bs(f)) {
					a++;
					continue;
				}
				if (n.length >= zs) throw Error("Demasiadas identidades para un solo ensayo");
				let m = t();
				if (typeof m != "string" || !m || m.length > 128) throw Error("Generador de identidad no válido");
				let h = "vc-historic-" + m;
				if (r.has(h) || d.has(h)) throw Error("Identidad propuesta duplicada");
				r.add(h);
				let g = JSON.stringify(f);
				typeof g == "string" ? n.push(Object.freeze({
					teamId: s,
					field: e,
					index: c,
					beforeJson: g,
					proposedId: h
				})) : a++;
			}
		}
	}
	return Object.freeze({
		schema: 1,
		dryRun: !0,
		authoritative: !1,
		proposals: Object.freeze(n),
		conflicts: i,
		invalid: a,
		alreadyIdentified: o
	});
}
function Ws(e, t) {
	if (!Bs(e) || t?.schema !== 1 || t.dryRun !== !0) throw Error("Ensayo de identidades no válido");
	let n = Object.create(null);
	for (let t of Object.keys(e)) {
		let r = e[t];
		if (!Bs(r)) throw Error("Equipo incompatible");
		let i = {};
		for (let e of [...Ls, ...Rs]) {
			if (!Vs(r, e)) continue;
			let t = JSON.stringify(r[e]);
			if (typeof t != "string") throw Error("Datos históricos no convertibles");
			i[e] = JSON.parse(t);
		}
		Object.defineProperty(n, t, {
			value: i,
			enumerable: !0,
			configurable: !0,
			writable: !0
		});
	}
	let r = /* @__PURE__ */ new Set();
	for (let e of t.proposals) {
		let t = n[e.teamId];
		if (!Bs(t) || !Ls.some((t) => t === e.field)) throw Error("Ubicación histórica modificada");
		let i = t[e.field];
		if (!Array.isArray(i) || !Bs(i[e.index]) || JSON.stringify(i[e.index]) !== e.beforeJson || Hs(i[e.index]) !== null) throw Error("Los datos originales cambiaron: genera un ensayo nuevo");
		if (r.has(e.proposedId)) throw Error("Identidad propuesta repetida");
		r.add(e.proposedId);
	}
	for (let e of t.proposals) {
		let t = n[e.teamId];
		t[e.field][e.index].id = e.proposedId;
	}
	let i = os(n, "rehearsal-only");
	return Object.freeze({
		dryRun: !0,
		applied: t.proposals.length,
		remaining: i.missingIds + i.duplicatedIds + i.invalidRecords,
		projected: Object.freeze(n)
	});
}
// src/state/club-recovery-runtime.ts
var Gs = /* @__PURE__ */ new WeakMap(), Ks = 0, qs = () => `recheck-${Date.now().toString(36)}-${(++Ks).toString(36)}`;
function Js(e) {
	let t = e.document, n = t?.getElementById("vc20565-check-recovery"), r = t?.getElementById("vc20565-preview-ids"), i = t?.getElementById("vc20565-recovery-status"), a = t?.getElementById("vc20565-ids-status");
	if (!n || !r || !i || !a) return null;
	let o = Gs.get(e);
	if (o) return o;
	let s = typeof e.indexedDB?.open == "function", c = typeof e.crypto?.randomUUID == "function", l = !1, u = !1, d = (e, t) => {
		u || (e.textContent = t);
	};
	n.disabled = !s, r.disabled = !c, d(i, s ? "Sin comprobar. Para ensayar una recuperación real, recarga antes la aplicación." : "No se puede comprobar la réplica en este navegador."), d(a, c ? "No se han propuesto IDs. El ensayo no modifica registros." : "Este navegador no ofrece generación segura de identificadores.");
	let f = async () => {
		if (u || l || !s) throw Error("Comprobación no disponible");
		l = !0, n.disabled = !0, r.disabled = !0, d(i, "Abriendo la réplica con una conexión nueva y comprobando los datos…");
		try {
			let t = X(e.VC_V1917_TEAM_STATE?.(), qs()), n = os(e.VC_V1917_TEAM_STATE?.(), qs()), r = await Is({
				factory: e.indexedDB,
				plan: n
			});
			return es(t, X(e.VC_V1917_TEAM_STATE?.(), qs())) ? r.status === "missing" ? d(i, "No existe una réplica incremental comprobable. Ejecuta primero el ensayo de V20.5.64.") : r.status === "different" ? d(i, "La réplica ya no coincide con el club actual. No se ha restaurado ni sobrescrito ningún dato.") : d(i, `Lectura tras reapertura coincidente: ${r.records} registros locales. ${r.partial ? "Cobertura parcial; hay IDs históricos pendientes." : "Cobertura completa de las entidades seleccionadas."} No demuestra sincronización en otro dispositivo.`) : d(i, "El club cambió durante la lectura. Repite la comprobación: no se puede confirmar esta versión."), r;
		} catch (e) {
			throw d(i, "No se pudo completar la comprobación. Conserva el guardado original y la copia JSON."), e;
		} finally {
			l = !1, u || (n.disabled = !s, r.disabled = !c);
		}
	}, p = () => {
		if (u || l || !c) throw Error("Ensayo de identidades no disponible");
		try {
			let t = e.VC_V1917_TEAM_STATE?.(), n = Us(t, () => e.crypto.randomUUID()), r = Ws(t, n), i = n.conflicts + n.invalid + r.remaining;
			return d(a, `Ensayo sin guardar: ${r.applied} IDs propuestos y ${i} incidencias pendientes. Los datos originales no se han modificado.`), Object.freeze({
				proposed: r.applied,
				unresolved: i,
				dryRun: !0
			});
		} catch (e) {
			throw d(a, "No se pudo simular una asignación segura. Los registros originales no se han modificado."), e;
		}
	}, m = () => {
		f().catch(() => {});
	}, h = () => {
		try {
			p();
		} catch {}
	};
	n.addEventListener("click", m), r.addEventListener("click", h);
	let g = Object.freeze({
		VERSION: "20.5.65",
		manualOnly: !0,
		authoritative: !1,
		verify: f,
		previewIds: p,
		dispose() {
			u || (u = !0, n.removeEventListener("click", m), r.removeEventListener("click", h), n.disabled = !0, r.disabled = !0, Gs.delete(e), e.VC_CLUB_RECOVERY_20565 === g && delete e.VC_CLUB_RECOVERY_20565);
		}
	});
	return e.VC_CLUB_RECOVERY_20565 = g, Gs.set(e, g), g;
}
// src/state/club-entity-rehydration.ts
var Ys = [...Z, "entityManifest"], Xs = /* @__PURE__ */ new Set([
	"jugadores",
	"historial",
	"planificacion",
	"plantillas",
	"sesionActual",
	"temporadas"
]), Zs = (e) => !!e && typeof e == "object" && !Array.isArray(e), Qs = (e, t, n, r) => JSON.stringify([
	e,
	t,
	n,
	r
]), $s = (e) => e.missingIds + e.duplicatedIds + e.invalidRecords, ec = (e, t, n = 0) => Object.freeze({
	status: e,
	dryRun: !0,
	readOnly: !0,
	authoritative: !1,
	records: n,
	teams: t.teamIds.length,
	pendingIds: $s(t)
});
function tc(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction(Ys, "readonly");
		} catch (e) {
			r(e);
			return;
		}
		let a, o = !1, s = /* @__PURE__ */ new Map(), c = (e) => {
			o || (o = !0, r(e || Error("No se pudo leer la réplica local")));
		};
		i.onerror = () => c(i.error), i.onabort = () => c(i.error), i.oncomplete = () => {
			o || (o = !0, n({
				manifest: a,
				rows: s
			}));
		};
		try {
			let e = i.objectStore("entityManifest").get("current");
			e.onsuccess = () => {
				a = e.result;
			}, e.onerror = () => c(e.error);
			for (let e of Z) {
				let n = i.objectStore(e);
				for (let r of t.rows[e]) {
					let e = n.get(r.key);
					e.onsuccess = () => {
						s.set(r.key, e.result);
					}, e.onerror = () => c(e.error);
				}
			}
		} catch (e) {
			try {
				i.abort();
			} catch {}
			c(e);
		}
	});
}
function nc(e, t) {
	if (e.schema !== 2 || !e.complete) throw Error("No se puede reconstruir un piloto incompleto");
	let n = Object.create(null);
	for (let r of e.teamIds) {
		let i = e.layout[r];
		if (!i || !Array.isArray(i.fields)) throw Error("Disposición de entidades ausente");
		let a = Object.create(null);
		for (let e of i.fields) {
			if (Object.prototype.hasOwnProperty.call(a, e)) throw Error("Campo repetido");
			if (Xs.has(e)) {
				let n = i.arrays[e];
				if (!Array.isArray(n)) throw Error("Orden histórico ausente");
				let o = [];
				for (let i of n) {
					let n = t.get(i);
					if (!n || n.teamId !== r || n.collection !== e || n.key !== i) throw Error("Entidad o clave histórica incompatible");
					o.push(JSON.parse(n.dataJson));
				}
				Object.defineProperty(a, e, {
					value: o,
					enumerable: !0,
					writable: !0
				});
			} else {
				if (![
					"meta",
					"temporada",
					"temporadaActual",
					"season",
					"seasonName"
				].includes(e)) throw Error("Campo no permitido en la reconstrucción");
				let n = Qs(e === "meta" ? "trainingEntities" : "seasonEntities", r, e, "singleton"), i = t.get(n);
				if (!i || i.teamId !== r || i.collection !== e || i.key !== n) throw Error("Campo histórico ausente");
				Object.defineProperty(a, e, {
					value: JSON.parse(i.dataJson),
					enumerable: !0,
					writable: !0
				});
			}
		}
		Object.defineProperty(n, r, {
			value: a,
			enumerable: !0
		});
	}
	return Object.freeze(n);
}
async function rc(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 2 || !Zs(e.source)) throw Error("Ensayo de recuperación no disponible");
	let { plan: t } = e;
	if (!t.complete) return ec("incomplete", t);
	let n = await Ps(e.factory);
	if (!n) return ec("missing", t);
	try {
		let r = await tc(n, t), i = r.manifest;
		if (!i) return ec("missing", t);
		if (!Zs(i) || i.schema !== 2 || !Zs(i.layout)) return ec("incompatible", t);
		let a = Object.fromEntries(Z.map((e) => [e, t.rows[e].map((e) => e.key)]));
		if (JSON.stringify(i.keys) !== JSON.stringify(a) || JSON.stringify(i.teamIds) !== JSON.stringify(t.teamIds) || i.totalChars !== t.totalChars || i.pendingIds !== $s(t) || JSON.stringify(i.layout) !== JSON.stringify(t.layout)) return ec("different", t);
		let o = 0;
		for (let e of Z) for (let n of t.rows[e]) {
			let e = r.rows.get(n.key);
			if (!e || e.key !== n.key || e.teamId !== n.teamId || e.collection !== n.collection || e.dataJson !== n.dataJson) return ec("different", t);
			o++;
		}
		try {
			let n = nc(t, r.rows);
			return ec(es(X(e.source, "dry-run"), X(n, "dry-run")) ? "ready" : "different", t, o);
		} catch {
			return ec("incompatible", t);
		}
	} finally {
		n.close();
	}
}
// src/state/club-entity-rehydration-runtime.ts
var ic = /* @__PURE__ */ new WeakMap(), ac = 0, oc = () => `rehydrate-${Date.now().toString(36)}-${(++ac).toString(36)}`;
function sc(e) {
	let t = e.document?.getElementById("vc20566-rehearse-recovery"), n = e.document?.getElementById("vc20566-rehydration-status");
	if (!t || !n) return null;
	let r = ic.get(e);
	if (r) return r;
	let i = typeof e.indexedDB?.open == "function", a = !1, o = !1;
	t.disabled = !i, n.textContent = i ? "Sin ensayar. Primero actualiza la réplica incremental V20.5.64." : "Este navegador no permite la comprobación de IndexedDB.";
	let s = (e) => {
		o || (n.textContent = e);
	}, c = async () => {
		if (!i || a || o) throw Error("Ensayo de recuperación no disponible");
		a = !0, t.disabled = !0, s("Leyendo y reconstruyendo las entidades en memoria, sin guardar cambios…");
		try {
			let t = e.VC_V1917_TEAM_STATE?.(), n = X(t, oc()), r = os(t, oc()), i = await rc({
				factory: e.indexedDB,
				plan: r,
				source: t
			});
			if (!es(n, X(e.VC_V1917_TEAM_STATE?.(), oc()))) return s("Los datos del club cambiaron durante el ensayo. Repítelo con el club estable."), Object.freeze({
				...i,
				status: "different"
			});
			switch (i.status) {
				case "ready":
					s(`Reconstrucción en memoria coincidente: ${i.records} registros de ${i.teams} equipos. Se conservaron orden y presencia de campos. No se restauró nada.`);
					break;
				case "incomplete":
					s(`Reconstrucción detenida: quedan ${i.pendingIds} incidencias de IDs o datos históricos. Conserva el guardado original.`);
					break;
				case "missing":
					s("No existe réplica incremental. Ejecuta antes el ensayo de cambios parciales.");
					break;
				case "incompatible":
					s("La réplica necesita metadatos de orden. Repite «Ensayar cambios parciales» y vuelve a intentarlo.");
					break;
				case "different": s("La réplica no coincide con los datos actuales. No se ha sustituido ni restaurado información.");
			}
			return i;
		} catch (e) {
			throw s("No pudo completarse la reconstrucción en memoria. Los datos originales están intactos."), e;
		} finally {
			a = !1, o || (t.disabled = !i);
		}
	}, l = () => {
		c().catch(() => {});
	};
	t.addEventListener("click", l);
	let u = Object.freeze({
		VERSION: "20.5.66",
		manualOnly: !0,
		authoritative: !1,
		rehearse: c,
		dispose() {
			o || (o = !0, t.removeEventListener("click", l), t.disabled = !0, ic.delete(e), e.VC_CLUB_REHYDRATION_20566 === u && delete e.VC_CLUB_REHYDRATION_20566);
		}
	});
	return ic.set(e, u), e.VC_CLUB_REHYDRATION_20566 = u, u;
}
// src/state/player-shadow.ts
var cc = "VolleyCoachPlayerShadowV2067", lc = "playerRows", uc = "playerManifest", dc = 2e4, fc = 5e6, pc = (e) => !!e && typeof e == "object" && !Array.isArray(e), mc = (e) => {
	if (!pc(e)) return null;
	for (let t of [
		"id",
		"uuid",
		"_id"
	]) {
		let n = e[t];
		if (typeof n == "string" && n.trim() || typeof n == "number" && Number.isSafeInteger(n)) return String(n).trim();
	}
	return null;
}, hc = (e, t, n = 0) => Object.freeze({
	status: e,
	readOnly: !0,
	authoritative: !1,
	records: n,
	pendingIds: t.pendingIds
});
function gc(e, t) {
	if (typeof e != "string" || !e || e.length > 12e6 || typeof t != "string" || !t || t.length > 128) throw Error("Instantánea de club o revisión no válida");
	let n = JSON.parse(e);
	if (!pc(n) || !pc(n.equiposData)) throw Error("Guardado principal sin equipos");
	let r = n.equiposData, i = Object.keys(r).sort();
	if (!i.length || i.length > 100) throw Error("Número de equipos inválido");
	let a = [], o = Object.create(null), s = Object.create(null), c = 0, l = 0;
	for (let e of i) {
		let t = r[e];
		if (!pc(t)) throw Error("Equipo incompatible");
		let n = Object.prototype.hasOwnProperty.call(t, "jugadores");
		s[e] = n;
		let i = n ? t.jugadores : [];
		if (!Array.isArray(i)) {
			c++, o[e] = Object.freeze([]);
			continue;
		}
		let u = i.map(mc), d = /* @__PURE__ */ new Map();
		for (let e of u) e && d.set(e, (d.get(e) || 0) + 1);
		let f = [];
		for (let t = 0; t < i.length; t++) {
			let n = u[t];
			if (!n || (d.get(n) || 0) > 1) {
				c++;
				continue;
			}
			let r = JSON.stringify([e, n]), o = JSON.stringify(i[t]);
			if (typeof o != "string") c++;
			else {
				if (l += o.length, l > fc || a.length >= dc) throw Error("Plantilla demasiado grande para la réplica");
				f.push(r), a.push(Object.freeze({
					key: r,
					teamId: e,
					dataJson: o
				}));
			}
		}
		o[e] = Object.freeze(f);
	}
	return a.sort((e, t) => e.key.localeCompare(t.key)), Object.freeze({
		schema: 1,
		revision: t,
		teamIds: Object.freeze(i),
		rows: Object.freeze(a),
		order: Object.freeze(o),
		present: Object.freeze(s),
		totalChars: l,
		pendingIds: c,
		complete: c === 0
	});
}
function _c(e) {
	return new Promise((t, n) => {
		let r = !1, i, a = (e) => {
			r || (r = !0, n(e || Error("No se pudo abrir la réplica")));
		};
		try {
			i = e.open(cc, 1);
		} catch (e) {
			a(e);
			return;
		}
		i.onupgradeneeded = () => {
			try {
				for (let e of [lc, uc]) i.result.objectStoreNames.contains(e) || i.result.createObjectStore(e, { keyPath: "key" });
			} catch (e) {
				try {
					i.transaction?.abort();
				} catch {}
				a(e);
			}
		}, i.onsuccess = () => {
			let e = i.result;
			r ? e.close() : !e.objectStoreNames.contains(lc) || !e.objectStoreNames.contains(uc) ? (e.close(), a(Error("Esquema de réplica incompatible"))) : (r = !0, t(e));
		}, i.onerror = () => a(i.error), i.onblocked = () => a(Error("Otra pestaña bloquea la réplica de jugadores"));
	});
}
function vc(e) {
	return new Promise((t, n) => {
		let r = !1, i = !1, a, o = (e) => {
			r || (r = !0, n(e || Error("No se pudo leer la réplica")));
		};
		try {
			a = e.open(cc);
		} catch (e) {
			o(e);
			return;
		}
		a.onupgradeneeded = () => {
			i = !0;
			try {
				a.transaction?.abort();
			} catch (e) {
				o(e);
			}
		}, a.onsuccess = () => {
			let e = a.result;
			r ? e.close() : i ? (e.close(), r = !0, t(null)) : !e.objectStoreNames.contains(lc) || !e.objectStoreNames.contains(uc) ? (e.close(), o(Error("Esquema de réplica incompatible"))) : (r = !0, t(e));
		}, a.onerror = () => {
			i && !r ? (r = !0, t(null)) : o(a.error);
		}, a.onblocked = () => o(Error("Otra pestaña bloquea la réplica"));
	});
}
function yc(e) {
	return {
		key: "current",
		schema: 1,
		revision: e.revision,
		teamIds: [...e.teamIds],
		keys: e.rows.map((e) => e.key),
		order: e.order,
		present: e.present,
		totalChars: e.totalChars,
		pendingIds: e.pendingIds
	};
}
var bc = (e, t, n = !1) => e?.schema === 1 && (!n || e.revision === t.revision) && e.totalChars === t.totalChars && e.pendingIds === t.pendingIds && JSON.stringify(e.keys) === JSON.stringify(t.rows.map((e) => e.key)) && JSON.stringify(e.order) === JSON.stringify(t.order) && JSON.stringify(e.present) === JSON.stringify(t.present) && JSON.stringify(e.teamIds) === JSON.stringify(t.teamIds);
async function xc(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction([lc, uc], "readwrite");
		} catch (e) {
			r(e);
			return;
		}
		let a = !1, o = 0, s = 0, c = 0, l = 0, u = (e) => {
			a || (a = !0, r(e || Error("No se guardó la réplica")));
		}, d = (e) => {
			try {
				i.abort();
			} catch {}
			u(e);
		};
		i.oncomplete = () => {
			a || (a = !0, n({
				added: o,
				changed: s,
				removed: c,
				unchanged: l
			}));
		}, i.onerror = () => u(i.error), i.onabort = () => u(i.error);
		try {
			let e = i.objectStore(lc), n = i.objectStore(uc), r = n.get("current");
			r.onsuccess = () => {
				try {
					let i = r.result;
					if (i !== void 0 && (i?.schema !== 1 || !Array.isArray(i?.keys))) throw Error("Catálogo anterior incompatible");
					let a = new Set(t.rows.map((e) => e.key));
					for (let t of i?.keys || []) {
						if (typeof t != "string") throw Error("Clave antigua incompatible");
						a.has(t) || (e.delete(t), c++);
					}
					for (let n of t.rows) {
						let t = e.get(n.key);
						t.onsuccess = () => {
							try {
								if (t.result?.dataJson === n.dataJson && t.result?.teamId === n.teamId) {
									l++;
									return;
								}
								t.result ? s++ : o++, e.put(n);
							} catch (e) {
								d(e);
							}
						}, t.onerror = () => d(t.error);
					}
					n.put(yc(t));
				} catch (e) {
					d(e);
				}
			}, r.onerror = () => d(r.error);
		} catch (e) {
			d(e);
		}
	});
}
function Sc(e, t, n) {
	return new Promise((r, i) => {
		let a;
		try {
			a = e.transaction([lc, uc], "readonly");
		} catch (e) {
			i(e);
			return;
		}
		let o = !1, s = !1, c = (e) => {
			s || (s = !0, i(e || Error("Fallo de lectura de la réplica")));
		};
		a.onerror = () => c(a.error), a.onabort = () => c(a.error), a.oncomplete = () => {
			s || (s = !0, r(!o));
		};
		try {
			let e = a.objectStore(uc).get("current");
			e.onsuccess = () => {
				bc(e.result, t, n) || (o = !0);
			}, e.onerror = () => {
				o = !0;
			};
			for (let e of t.rows) {
				let t = a.objectStore(lc).get(e.key);
				t.onsuccess = () => {
					(t.result?.key !== e.key || t.result?.teamId !== e.teamId || t.result?.dataJson !== e.dataJson) && (o = !0);
				}, t.onerror = () => {
					o = !0;
				};
			}
		} catch (e) {
			try {
				a.abort();
			} catch {}
			c(e);
		}
	});
}
async function Cc(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1 || !e.plan.complete) throw Error("La plantilla tiene IDs pendientes: no se crea la réplica");
	let t = await _c(e.factory);
	try {
		let n = await xc(t, e.plan);
		if (!await Sc(t, e.plan, !0)) throw Error("La lectura de la réplica no coincide");
		return Object.freeze({
			status: "verified",
			authoritative: !1,
			records: e.plan.rows.length,
			...n
		});
	} finally {
		t.close();
	}
}
async function wc(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1) throw Error("Inspección de jugadores no disponible");
	if (!e.plan.complete) return hc("incomplete", e.plan);
	let t = await vc(e.factory);
	if (!t) return hc("missing", e.plan);
	try {
		return hc(await Sc(t, e.plan, !1) ? "verified" : "different", e.plan, e.plan.rows.length);
	} finally {
		t.close();
	}
}
function Tc(e) {
	return typeof e?.deleteDatabase == "function" ? new Promise((t, n) => {
		let r = !1, i, a = (e) => {
			r || (r = !0, n(e || Error("No pudo borrarse la réplica")));
		};
		try {
			i = e.deleteDatabase(cc);
		} catch (e) {
			a(e);
			return;
		}
		i.onsuccess = () => {
			r || (r = !0, t(!0));
		}, i.onerror = () => a(i.error), i.onblocked = () => a(Error("Cierra otras pestañas antes de borrar la réplica"));
	}) : Promise.reject(Error("Borrado no disponible"));
}
// src/state/player-shadow-lock.ts
var Ec = "volley-coach-players-shadow-20.5.68";
function Q(e, t = Ec) {
	return !e || typeof e.request != "function" ? Promise.reject(Error("El navegador no ofrece bloqueo seguro entre pestañas")) : new Promise((n, r) => {
		let i = !1, a = (e) => {
			i || (i = !0, n(e));
		}, o = (e) => {
			i || (i = !0, r(e));
		}, s = () => {}, c = new Promise((e) => {
			s = e;
		});
		try {
			Promise.resolve(e.request(t, {
				mode: "exclusive",
				ifAvailable: !0
			}, async (e) => {
				if (!e) {
					a(null);
					return;
				}
				let t = () => {}, n = new Promise((e) => {
					t = e;
				}), r = !1;
				a(Object.freeze({
					release: () => {
						r || (r = !0, t());
					},
					released: c
				})), await n;
			})).then(s, (e) => {
				s(), o(e);
			});
		} catch (e) {
			o(e);
		}
	});
}
// src/state/player-shadow-backup.ts
var Dc = (e, t, n = 0, r) => Object.freeze({
	status: e,
	readOnly: !0,
	authoritative: !1,
	records: n,
	pendingIds: t.pendingIds,
	...r === void 0 ? {} : { json: r }
}), Oc = (e, t) => Object.prototype.hasOwnProperty.call(e, t);
function kc(e, t) {
	return new Promise((n, r) => {
		let i;
		try {
			i = e.transaction(["playerRows", "playerManifest"], "readonly");
		} catch (e) {
			r(e);
			return;
		}
		let a = !1, o, s = /* @__PURE__ */ new Map(), c = (e) => {
			a || (a = !0, r(e || Error("No se pudo reconstruir la plantilla")));
		};
		i.onerror = () => c(i.error), i.onabort = () => c(i.error), i.oncomplete = () => {
			a || (a = !0, n({
				manifest: o,
				rows: s
			}));
		};
		try {
			let e = i.objectStore("playerManifest").get("current");
			e.onsuccess = () => {
				o = e.result;
			}, e.onerror = () => c(e.error);
			let n = i.objectStore("playerRows");
			for (let e of t.rows) {
				let t = n.get(e.key);
				t.onsuccess = () => s.set(e.key, t.result), t.onerror = () => c(t.error);
			}
		} catch (e) {
			try {
				i.abort();
			} catch {}
			c(e);
		}
	});
}
function Ac(e, t) {
	if (!e.complete || e.schema !== 1) throw Error("IDs pendientes en la plantilla");
	let n = Object.create(null);
	for (let r of e.teamIds) {
		let i = e.order[r];
		if (!Array.isArray(i)) throw Error("Orden de la plantilla incompatible");
		let a = Object.create(null);
		if (e.present[r]) {
			let e = [];
			for (let n of i) {
				let i = t.get(n);
				if (!i || i.key !== n || i.teamId !== r) throw Error("Falta una entidad de jugador");
				let a = JSON.parse(n);
				if (!Array.isArray(a) || a.length !== 2 || a[0] !== r) throw Error("Clave de jugador incompatible");
				e.push(JSON.parse(i.dataJson));
			}
			Object.defineProperty(a, "jugadores", {
				value: e,
				enumerable: !0
			});
		} else if (i.length) throw Error("Campo ausente con registros inesperados");
		Object.defineProperty(n, r, {
			value: a,
			enumerable: !0
		});
	}
	return Object.freeze(n);
}
async function jc(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1) throw Error("Copia de recuperación no disponible");
	let t = e.plan;
	if (!t.complete) return Dc("incomplete", t);
	let n = await vc(e.factory);
	if (!n) return Dc("missing", t);
	try {
		let e = await kc(n, t), r = e.manifest;
		if (!r || r.schema !== 1 || r.pendingIds !== 0 || r.totalChars !== t.totalChars || JSON.stringify(r.teamIds) !== JSON.stringify(t.teamIds) || JSON.stringify(r.keys) !== JSON.stringify(t.rows.map((e) => e.key)) || JSON.stringify(r.order) !== JSON.stringify(t.order) || JSON.stringify(r.present) !== JSON.stringify(t.present)) return Dc("different", t);
		for (let n of t.rows) {
			let r = e.rows.get(n.key);
			if (r?.key !== n.key || r?.teamId !== n.teamId || r?.dataJson !== n.dataJson) return Dc("different", t);
		}
		try {
			let n = Ac(t, e.rows);
			if (Object.keys(n).length !== t.teamIds.length || t.teamIds.some((e) => !Oc(n, e))) return Dc("different", t);
			let r = JSON.stringify({
				schema: "volley-coach-player-backup",
				version: 1,
				scope: "jugadores",
				authoritative: !1,
				exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
				teams: n
			});
			if (r.length > 6e6) throw Error("Copia de jugadores demasiado grande");
			return Dc("ready", t, t.rows.length, r);
		} catch {
			return Dc("different", t);
		}
	} finally {
		n.close();
	}
}
// src/state/player-shadow-reopen.ts
var Mc = "vc20570-player-reopen-once", Nc = "vc-player-reopen-v1", Pc = 6e5, Fc = 864e5, Ic = (e, t = 0) => Object.freeze({
	status: e,
	readOnly: !0,
	authoritative: !1,
	records: t
});
async function Lc(e, t) {
	if (typeof e != "string" || e.length > 12e6 || typeof t?.digest != "function") throw Error("No se puede comprobar la huella de la copia");
	let n = await t.digest("SHA-256", new TextEncoder().encode(e));
	return Array.from(new Uint8Array(n), (e) => e.toString(16).padStart(2, "0")).join("");
}
function Rc(e, t, n = Pc) {
	if (typeof e != "string" || e.length > 512 || !Number.isSafeInteger(t) || !Number.isSafeInteger(n) || n < 1 || n > 864e5) return { status: "invalid" };
	let r;
	try {
		r = JSON.parse(e);
	} catch {
		return { status: "invalid" };
	}
	if (!r || typeof r != "object") return { status: "invalid" };
	let i = r;
	return i.schema !== Nc || !Number.isSafeInteger(i.createdAt) || !Number.isSafeInteger(i.records) || Number(i.records) < 0 || Number(i.records) > 2e4 || typeof i.digest != "string" || !/^[a-f0-9]{64}$/.test(i.digest) ? { status: "invalid" } : Number(i.createdAt) > t || t - Number(i.createdAt) > n ? { status: "expired" } : {
		status: "valid",
		ticket: i
	};
}
async function zc(e) {
	let t = gc(e.raw, "reopen-preflight"), n = await wc({
		factory: e.factory,
		plan: t
	});
	if (n.status !== "verified") throw Error("La copia de jugadores no coincide: " + n.status);
	let r = await Lc(e.raw, e.subtle);
	return JSON.stringify(Object.freeze({
		schema: Nc,
		createdAt: e.now,
		digest: r,
		records: n.records
	}));
}
async function Bc(e) {
	let t = Rc(e.ticket, e.now, e.maxAgeMs);
	if (t.status !== "valid") return Ic(t.status);
	let n = t.ticket, r;
	try {
		r = gc(e.raw, "reopen-after-reload");
	} catch {
		return Ic("different");
	}
	if (!r.complete) return Ic("incomplete");
	if (r.rows.length !== n.records || await Lc(e.raw, e.subtle) !== n.digest) return Ic("different");
	let i = await wc({
		factory: e.factory,
		plan: r
	});
	return Ic(i.status === "verified" ? "verified" : i.status, i.records);
}
// src/state/player-shadow-cold-recovery.ts
var Vc = "vc20571-player-cold-check-once", Hc = (e) => zc(e), Uc = (e) => Bc({
	...e,
	maxAgeMs: Fc
}), Wc = "volleyCoachStateV43", Gc = "VC-LZW16-1:";
function Kc(e, t) {
	let n = e.localStorage.getItem(Wc);
	if (!n) throw Error(t.missing);
	if (n.startsWith("VC-LZW16-1:")) {
		let r = e.VC_STORAGE_QUOTA_1531?.unpack;
		if (typeof r != "function") throw Error(t.compact);
		return r(n);
	}
	return n;
}
// src/state/player-shadow-runtime.ts
var qc = /* @__PURE__ */ new WeakMap(), Jc = 0, Yc = () => `player-shadow-${Date.now().toString(36)}-${(++Jc).toString(36)}`;
function Xc(e) {
	let t = e.document, n = t?.getElementById("vc20567-arm-players"), r = t?.getElementById("vc20567-pause-players"), i = t?.getElementById("vc20567-check-players"), a = t?.getElementById("vc20567-erase-players"), o = t?.getElementById("vc20569-download-players"), s = t?.getElementById("vc20570-reopen-players"), c = t?.getElementById("vc20570-reopen-status"), l = t?.getElementById("vc20571-prepare-cold"), u = t?.getElementById("vc20571-verify-cold"), d = t?.getElementById("vc20571-cancel-cold"), f = t?.getElementById("vc20571-cold-status"), p = t?.getElementById("vc20567-player-shadow-status");
	if (!n || !r || !i || !a || !o || !s || !c || !l || !u || !d || !f || !p) return null;
	let m = qc.get(e);
	if (m) return m;
	let h = typeof e.indexedDB?.open == "function" && typeof e.indexedDB?.deleteDatabase == "function" && !!e.localStorage, g = e.navigator?.locks, _ = h && typeof g?.request == "function", v = !1;
	try {
		v = typeof e.sessionStorage?.getItem == "function" && typeof e.sessionStorage?.setItem == "function" && typeof e.sessionStorage?.removeItem == "function";
	} catch {}
	let y = _ && typeof e.crypto?.subtle?.digest == "function" && typeof e.location?.reload == "function" && v, b = _ && typeof e.crypto?.subtle?.digest == "function", x = !1, S = !1, C = !1, w = !1, T = !1, E = !1, D = !1, O = !1, k = null, A = null, j = null, M = null, N = (e) => {
		C || (p.textContent = e);
	}, P = (e) => {
		C || (c.textContent = e), N(e);
	}, F = (e) => {
		C || (f.textContent = e), N(e);
	}, I = () => {
		try {
			return e.localStorage.getItem(Vc);
		} catch {
			return null;
		}
	}, L = () => {
		n.disabled = !_ || x || S || !!k || !!A || C || E || D || O, r.disabled = !x || C, i.disabled = !h || C || E || D || O, a.disabled = !_ || C || E || D || O, o.disabled = !_ || C || E || D || O, s.disabled = !y || C || E || D || O;
		let e = C || E || D || O, t = !!I();
		l.disabled = !b || e || t, u.disabled = !b || e || !t, d.disabled = !b || e || !t;
	};
	L(), N(_ ? "Copia paralela apagada. V20.5.68 protege la sesión con un bloqueo exclusivo entre pestañas." : "La copia paralela requiere IndexedDB y Web Locks para impedir escrituras simultáneas. La inspección de solo lectura puede seguir disponible.");
	let R = () => Kc(e, {
		missing: "No hay un guardado local principal confirmado",
		compact: "Estado compacto no disponible para lectura"
	}), ee = async () => {
		if (!(w || C || !x)) {
			w = !0;
			try {
				for (; x && j !== null;) {
					let t = j;
					j = null;
					let n = gc(t, Yc());
					if (!n.complete) throw Error(`IDs pendientes: ${n.pendingIds}`);
					let r = await Cc({
						factory: e.indexedDB,
						plan: n
					});
					N(`Copia paralela verificada: ${r.records} jugadores. ${r.added} nuevos, ${r.changed} actualizados, ${r.removed} eliminados de la copia. El guardado original continúa activo.`);
				}
			} catch {
				x = !1, j = null, N("Copia paralela detenida por una incompatibilidad o fallo local. El guardado principal no se ha modificado. Revisa los IDs y la copia JSON.");
			} finally {
				w = !1, M = null, L(), x || re();
			}
		}
	}, z = () => {
		T || w || C || !x || (T = !0, setTimeout(() => {
			T = !1, x && !C && (M = ee());
		}, 0));
	}, te = (e) => {
		x && !C && (typeof e != "string" || !e || e.length > 12e6 ? (H(), N("Copia paralela pausada: el estado confirmado supera los límites de prueba.")) : (j = e, z()));
	}, ne = async () => {
		for (; T || w || M;) M ? await M : await new Promise((e) => setTimeout(e, 0));
	}, re = () => A || (A = (async () => {
		await ne();
		let e = k;
		k = null, e?.release(), e && await e.released, A = null, L();
	})(), A), B = async () => {
		await ne(), A && await A;
	}, V = async () => {
		if (!_ || C || x || S || k || A || O) throw Error("No se puede activar: copia ocupada o bloqueo no disponible");
		let e = R(), t = gc(e, Yc());
		if (!t.complete) throw Error(`Hay ${t.pendingIds} identidades pendientes`);
		S = !0, L();
		try {
			let t = await Q(g);
			if (!t) throw Error("Otra pestaña ya tiene activada la copia paralela");
			if (C || !S) {
				t.release();
				return;
			}
			k = t, x = !0, N("Copia paralela protegida para esta sesión. Comprobando el último guardado confirmado…"), te(e);
		} finally {
			S = !1, L();
		}
	}, H = () => {
		x = !1, S = !1, j = null, L(), re(), N(w ? "Copia paralela pausada. La transacción ya iniciada finalizará antes de liberar el bloqueo." : "Copia paralela desactivada. El bloqueo de esta sesión se ha liberado y el guardado principal sigue activo.");
	}, ie = async () => {
		if (!h || C) throw Error("Inspección de jugadores no disponible");
		let t = R(), n = gc(t, Yc()), r = await wc({
			factory: e.indexedDB,
			plan: n
		});
		if (R() !== t) return N("El guardado principal cambió durante la lectura. Repite la comprobación."), Object.freeze({
			...r,
			status: "different"
		});
		let i = {
			verified: `Coincidencia de ${r.records} jugadores con el último guardado local. No implica sincronización remota.`,
			missing: "No existe todavía copia paralela de jugadores.",
			different: "La copia paralela y el guardado local no coinciden.",
			incomplete: `Hay ${r.pendingIds} identidades incompletas o duplicadas; no se puede certificar la copia.`
		};
		return N(i[r.status]), r;
	}, ae = async () => {
		if (!_ || C) throw Error("Borrado protegido no disponible");
		H(), await B();
		let t = await Q(g);
		if (!t) throw Error("Otra pestaña está usando la copia; no se elimina");
		try {
			let t = await Tc(e.indexedDB);
			return N("Se eliminó únicamente la copia paralela de jugadores. El club original no cambió."), t;
		} finally {
			t.release(), await t.released;
		}
	}, oe = async () => {
		if (!_ || C) throw Error("Exportación protegida no disponible");
		H(), await B();
		let t = await Q(g);
		if (!t) throw Error("Otra pestaña tiene activa la copia de jugadores");
		try {
			let t = R(), n = gc(t, Yc()), r = await jc({
				factory: e.indexedDB,
				plan: n
			});
			if (R() !== t) return N("El club cambió durante la preparación de la copia. Repite el ensayo."), Object.freeze({
				...r,
				status: "different",
				json: void 0
			});
			let i = {
				ready: `Copia comprobada: ${r.records} jugadores. La descarga contiene únicamente las plantillas.`,
				missing: "No existe una copia paralela que se pueda exportar.",
				different: "La copia paralela no coincide con el guardado principal. No se descarga información antigua.",
				incomplete: `La copia está bloqueada por ${r.pendingIds} identidades pendientes.`
			};
			return N(i[r.status]), r;
		} finally {
			t.release(), await t.released;
		}
	}, se = async () => {
		if (!y || C || E || D || O) throw Error("Prueba de reapertura no disponible");
		E = !0, L();
		try {
			H(), await B();
			let t = await Q(g);
			if (!t) throw Error("Hay otra pestaña con la copia activa");
			try {
				let t = R(), n = await zc({
					raw: t,
					factory: e.indexedDB,
					subtle: e.crypto.subtle,
					now: Date.now()
				});
				if (R() !== t) throw Error("El club cambió durante la comprobación");
				e.sessionStorage.setItem(Mc, n);
			} finally {
				t.release(), await t.released;
			}
			P("Copia verificada antes de recargar. Comenzando la prueba de reapertura…");
			try {
				e.location.reload();
			} catch (t) {
				throw e.sessionStorage.removeItem(Mc), t;
			}
		} finally {
			E = !1, L();
		}
	}, ce = async (t) => {
		D = !0, L(), P("Volviendo a abrir la copia de jugadores desde IndexedDB…");
		try {
			if (!y) throw Error("El navegador no permite verificar esta reapertura");
			let n = await Q(g);
			if (!n) throw Error("Otra pestaña mantiene el bloqueo; la reapertura no se ha certificado");
			try {
				let n = R(), r = await Bc({
					ticket: t,
					raw: n,
					factory: e.indexedDB,
					subtle: e.crypto.subtle,
					now: Date.now()
				});
				if (R() !== n) throw Error("El guardado original cambió durante la reapertura");
				let i = {
					verified: `Reapertura comprobada: ${r.records} jugadores coinciden en una conexión IndexedDB nueva. Solo prueba recarga normal; no garantiza recuperación tras apagón ni sincronización con otro dispositivo.`,
					missing: "Prueba no superada: falta la base IndexedDB después de recargar.",
					different: "Prueba no superada: el club o los registros de IndexedDB cambiaron.",
					incomplete: "Prueba no superada: hay identidades de jugadores pendientes.",
					expired: "Prueba caducada: han pasado más de diez minutos desde su inicio.",
					invalid: "Prueba rechazada: la marca de sesión no es válida."
				};
				P(i[r.status]);
			} finally {
				n.release(), await n.released;
			}
		} catch {
			P("No se pudo certificar la reapertura de jugadores. No se ha modificado el club. Cierra otras pestañas y comprueba la copia de nuevo.");
		} finally {
			D = !1, L();
		}
	}, le = async (e) => {
		if (!b || C || O || E || D) throw Error("Comprobación de cierre no disponible");
		O = !0, L();
		try {
			H(), await B();
			let t = await Q(g);
			if (!t) throw Error("Otra pestaña está utilizando la réplica");
			try {
				return await e();
			} finally {
				t.release(), await t.released;
			}
		} finally {
			O = !1, L();
		}
	}, ue = () => le(async () => {
		if (I() !== null) throw Error("Ya existe una prueba pendiente");
		let t = R(), n = await Hc({
			raw: t,
			factory: e.indexedDB,
			subtle: e.crypto.subtle,
			now: Date.now()
		});
		if (R() !== t) throw Error("El club cambió antes de guardar la comprobación");
		if (e.localStorage.setItem(Vc, n), e.localStorage.getItem("vc20571-player-cold-check-once") !== n) throw Error("El navegador no confirmó el comprobante local");
		F("Prueba preparada. Cierra COMPLETAMENTE el navegador y vuelve después a Gestión para pulsar «Verificar tras el cierre». El club no se ha modificado.");
	}), de = () => le(async () => {
		let t = I();
		if (!t) throw Error("No hay una prueba de cierre preparada");
		let n = R(), r = await Uc({
			ticket: t,
			raw: n,
			factory: e.indexedDB,
			subtle: e.crypto.subtle,
			now: Date.now()
		});
		if (R() !== n || I() !== t) throw Error("El club o la marca cambiaron durante la recuperación");
		e.localStorage.removeItem(Vc);
		let i = {
			verified: `Verificación posterior al cierre: ${r.records} jugadores siguen coincidiendo con el guardado principal. No podemos determinar desde la web si el proceso fue forzado ni certificar resistencia a apagones.`,
			missing: "Prueba no superada: IndexedDB no conserva la réplica de jugadores.",
			different: "Prueba no superada: cambiaron el guardado principal o las entidades de jugadores.",
			incomplete: "Prueba no superada: hay jugadores sin identidad estable.",
			expired: "Prueba caducada: han pasado más de 24 horas.",
			invalid: "Prueba rechazada: el comprobante local es inválido."
		};
		return F(i[r.status]), r;
	}), fe = () => le(async () => {
		e.localStorage.removeItem(Vc), F("Prueba cancelada. Solo se eliminó el comprobante de esta prueba; no se tocaron jugadores, scouting, vídeo ni nube.");
	}), pe = () => {
		e.confirm("La réplica opcional guardará datos de jugadores en este dispositivo. ¿Tienes copia JSON de seguridad y deseas activarla solo para esta sesión?") && V().catch(() => N("No se pudo activar: otra pestaña puede estar usando la copia, o hay IDs de jugadores pendientes."));
	}, me = () => H(), he = () => {
		ie().catch(() => N("No se pudo comprobar la copia de jugadores."));
	}, ge = () => {
		e.confirm("¿Eliminar solo la réplica de jugadores V20.5.67? No se borrará el club principal.") && ae().catch(() => N("No se ha eliminado la copia. Otra pestaña puede estar utilizándola."));
	}, _e = () => {
		e.confirm("Esta descarga contiene datos personales de jugadores. ¿Quieres crear una copia JSON solo de plantilla, verificada y para guardar en un lugar protegido?") && oe().then((e) => {
			if (e.status !== "ready" || !e.json) return;
			let n = new Blob([e.json], { type: "application/json;charset=utf-8" }), r = URL.createObjectURL(n);
			try {
				let e = t.createElement("a");
				e.href = r, e.download = "Volley_Coach_Jugadores_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json", e.click();
			} finally {
				setTimeout(() => URL.revokeObjectURL(r), 1e3);
			}
		}).catch(() => N("No se pudo preparar la descarga segura de jugadores. No se modificaron los datos."));
	}, ve = () => {
		e.confirm("La página se recargará una vez. Se comparará la réplica de jugadores con el último guardado confirmado antes y después; no se tocarán tus datos. ¿Continuar?") && se().catch(() => P("No se pudo iniciar la prueba: comprueba primero que las plantillas estén verificadas y no haya otra pestaña activa."));
	}, ye = () => {
		e.confirm("¿Preparar una comprobación opcional para cerrar el navegador y verificar luego la copia de jugadores? Se guardará SOLO una huella y fecha, sin datos personales.") && ue().catch(() => F("No se preparó la prueba de cierre. Comprueba que los jugadores coinciden, que no hay otra pestaña activa y que queda espacio local."));
	}, be = () => {
		de().catch(() => F("No se ha podido verificar el cierre. La prueba pendiente no se borra: comprueba el bloqueo de otras pestañas y vuelve a intentarlo."));
	}, xe = () => {
		e.confirm("¿Cancelar la prueba pendiente? Solo se elimina su comprobante, nunca los datos del club.") && fe().catch(() => F("No se pudo cancelar: otra pestaña puede tener el bloqueo."));
	}, Se = (e) => {
		e.key === "vc20571-player-cold-check-once" && L(), e.key === "volleyCoachStateV43" && (x || S) && (H(), N("Copia paralela detenida: otra pestaña modificó el guardado principal. Vuelve a comprobar los datos antes de activarla."));
	}, Ce = () => {
		(x || S) && H();
	};
	n.addEventListener("click", pe), r.addEventListener("click", me), i.addEventListener("click", he), a.addEventListener("click", ge), o.addEventListener("click", _e), s.addEventListener("click", ve), l.addEventListener("click", ye), u.addEventListener("click", be), d.addEventListener("click", xe), e.addEventListener?.("storage", Se), e.addEventListener?.("pagehide", Ce);
	let we = Object.freeze({
		VERSION: "20.5.67",
		manualOnly: !0,
		authoritative: !1,
		crossTabSafe: !0,
		enabled: () => x,
		arm: V,
		pause: H,
		onConfirmedWrite: te,
		inspect: ie,
		backup: oe,
		reopen: se,
		prepareCold: ue,
		verifyCold: de,
		cancelCold: fe,
		erase: ae,
		whenIdle: B,
		dispose() {
			C || (H(), C = !0, n.removeEventListener("click", pe), r.removeEventListener("click", me), i.removeEventListener("click", he), a.removeEventListener("click", ge), o.removeEventListener("click", _e), s.removeEventListener("click", ve), l.removeEventListener("click", ye), u.removeEventListener("click", be), d.removeEventListener("click", xe), e.removeEventListener?.("storage", Se), e.removeEventListener?.("pagehide", Ce), L(), qc.delete(e), e.VC_PLAYER_SHADOW_20567 === we && delete e.VC_PLAYER_SHADOW_20567);
		}
	});
	qc.set(e, we), e.VC_PLAYER_SHADOW_20567 = we, I() !== null && F("Hay una prueba de cierre pendiente. Si ya has vuelto a abrir el navegador, pulsa «Verificar tras el cierre». Si no, ciérralo completamente antes.");
	try {
		let t = e.sessionStorage?.getItem(Mc);
		t != null && (e.sessionStorage.removeItem(Mc), ce(t));
	} catch {
		P("No se pudo acceder a la marca de reapertura. El club permanece intacto.");
	}
	return we;
}
// src/state/training-shadow.ts
var Zc = "VolleyCoachTrainingShadowV2072", Qc = [
	"sesionActual",
	"historial",
	"planificacion",
	"plantillas"
], $c = "trainingRows", el = "trainingManifest", tl = 2e4, nl = 5e6, rl = (e) => !!e && typeof e == "object" && !Array.isArray(e), il = (e, t) => Object.prototype.hasOwnProperty.call(e, t), al = (e) => {
	if (!rl(e)) return null;
	for (let t of [
		"id",
		"uuid",
		"_id"
	]) {
		let n = e[t];
		if (typeof n == "string" && n.trim() || typeof n == "number" && Number.isSafeInteger(n)) return String(n).trim();
	}
	return null;
}, ol = (e, t, n = 0) => Object.freeze({
	status: e,
	records: n,
	pendingIds: t.pendingIds,
	readOnly: !0,
	authoritative: !1
});
function sl(e, t) {
	if (typeof e != "string" || !e || e.length > 12e6 || typeof t != "string" || !t || t.length > 128) throw Error("Guardado original o revisión no válidos");
	let n = JSON.parse(e);
	if (!rl(n) || !rl(n.equiposData)) throw Error("Guardado principal sin equipos");
	let r = Object.keys(n.equiposData).sort();
	if (!r.length || r.length > 100) throw Error("Número de equipos incompatible");
	let i = [], a = Object.create(null), o = 0, s = 0, c = (e, t, n, r) => {
		let a = JSON.stringify(r);
		if (typeof a != "string") return o++, !1;
		if (s += a.length, i.length >= tl || s > nl) throw Error("Entrenamientos demasiado grandes para la réplica");
		return i.push(Object.freeze({
			key: n,
			teamId: e,
			field: t,
			dataJson: a
		})), !0;
	};
	for (let e of r) {
		let t = n.equiposData[e];
		if (!rl(t)) throw Error("Equipo de entrenamiento incompatible");
		let r = Object.create(null), i = Object.create(null);
		for (let n of Qc) {
			if (r[n] = il(t, n), !r[n]) continue;
			if (!Array.isArray(t[n])) {
				o++;
				continue;
			}
			let a = t[n], s = a.map(al), l = /* @__PURE__ */ new Map();
			for (let e of s) e !== null && l.set(e, (l.get(e) || 0) + 1);
			let u = [];
			for (let t = 0; t < a.length; t++) {
				let r = s[t];
				if (r === null || (l.get(r) || 0) > 1) {
					o++;
					continue;
				}
				let i = JSON.stringify([
					e,
					n,
					r
				]);
				c(e, n, i, a[t]) && u.push(i);
			}
			i[n] = Object.freeze(u);
		}
		r.meta = il(t, "meta"), r.meta && c(e, "meta", JSON.stringify([
			e,
			"meta",
			"singleton"
		]), t.meta), Object.defineProperty(a, e, {
			value: Object.freeze({
				present: Object.freeze(r),
				order: Object.freeze(i)
			}),
			enumerable: !0
		});
	}
	return i.sort((e, t) => e.key.localeCompare(t.key)), Object.freeze({
		schema: 1,
		revision: t,
		teams: Object.freeze(r),
		rows: Object.freeze(i),
		layout: Object.freeze(a),
		pendingIds: o,
		totalChars: s,
		complete: o === 0
	});
}
var cl = (e) => ({
	key: "current",
	schema: 1,
	revision: e.revision,
	teams: [...e.teams],
	keys: e.rows.map((e) => e.key),
	layout: e.layout,
	totalChars: e.totalChars,
	pendingIds: e.pendingIds
}), ll = (e, t) => e?.schema === 1 && e.totalChars === t.totalChars && e.pendingIds === 0 && JSON.stringify(e.teams) === JSON.stringify(t.teams) && JSON.stringify(e.keys) === JSON.stringify(t.rows.map((e) => e.key)) && JSON.stringify(e.layout) === JSON.stringify(t.layout);
function ul(e) {
	return new Promise((t, n) => {
		let r = !1, i = !1, a, o = (e) => {
			r || (r = !0, n(e || Error("No se pudo leer IndexedDB")));
		};
		try {
			a = e.open(Zc);
		} catch (e) {
			o(e);
			return;
		}
		a.onupgradeneeded = () => {
			i = !0;
			try {
				a.transaction?.abort();
			} catch (e) {
				o(e);
			}
		}, a.onsuccess = () => {
			let e = a.result;
			r ? e.close() : i ? (e.close(), r = !0, t(null)) : !e.objectStoreNames.contains($c) || !e.objectStoreNames.contains(el) ? (e.close(), o(Error("Esquema de entrenamientos incompatible"))) : (r = !0, t(e));
		}, a.onerror = () => {
			i && !r ? (r = !0, t(null)) : o(a.error);
		}, a.onblocked = () => o(Error("Otra pestaña bloquea los entrenamientos"));
	});
}
function dl(e) {
	return new Promise((t, n) => {
		let r = !1, i, a = (e) => {
			r || (r = !0, n(e || Error("No se pudo abrir IndexedDB")));
		};
		try {
			i = e.open(Zc, 1);
		} catch (e) {
			a(e);
			return;
		}
		i.onupgradeneeded = () => {
			try {
				for (let e of [$c, el]) i.result.objectStoreNames.contains(e) || i.result.createObjectStore(e, { keyPath: "key" });
			} catch (e) {
				try {
					i.transaction?.abort();
				} catch {}
				a(e);
			}
		}, i.onsuccess = () => {
			let e = i.result;
			r ? e.close() : !e.objectStoreNames.contains($c) || !e.objectStoreNames.contains(el) ? (e.close(), a(Error("Esquema de entrenamientos incompatible"))) : (r = !0, t(e));
		}, i.onerror = () => a(i.error), i.onblocked = () => a(Error("Otra pestaña bloquea la réplica de entrenamientos"));
	});
}
function fl(e, t) {
	return new Promise((n, r) => {
		let i, a = !0, o = !1;
		try {
			i = e.transaction([$c, el], "readonly");
		} catch (e) {
			r(e);
			return;
		}
		let s = (e) => {
			o || (o = !0, r(e || Error("Lectura incompleta")));
		};
		i.oncomplete = () => {
			o || (o = !0, n(a));
		}, i.onerror = () => s(i.error), i.onabort = () => s(i.error);
		try {
			let e = i.objectStore(el).get("current");
			e.onsuccess = () => {
				ll(e.result, t) || (a = !1);
			}, e.onerror = () => {
				a = !1;
			};
			let n = i.objectStore($c), r = n.getAllKeys();
			r.onsuccess = () => {
				JSON.stringify(r.result.map(String).sort()) !== JSON.stringify(t.rows.map((e) => e.key).sort()) && (a = !1);
			}, r.onerror = () => {
				a = !1;
			};
			for (let e of t.rows) {
				let t = n.get(e.key);
				t.onsuccess = () => {
					(t.result?.key !== e.key || t.result?.teamId !== e.teamId || t.result?.field !== e.field || t.result?.dataJson !== e.dataJson) && (a = !1);
				}, t.onerror = () => {
					a = !1;
				};
			}
		} catch (e) {
			try {
				i.abort();
			} catch {}
			s(e);
		}
	});
}
async function pl(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1 || !e.plan.complete) throw Error("Entrenamientos con IDs pendientes: no se crea la réplica");
	let t = await dl(e.factory);
	try {
		let n = await new Promise((n, r) => {
			let i, a = !1, o = 0, s = 0, c = 0, l = 0;
			try {
				i = t.transaction([$c, el], "readwrite");
			} catch (e) {
				r(e);
				return;
			}
			let u = (e) => {
				a || (a = !0, r(e || Error("Escritura incompleta")));
			}, d = (e) => {
				try {
					i.abort();
				} catch {}
				u(e);
			};
			i.oncomplete = () => {
				a || (a = !0, n({
					added: o,
					changed: s,
					removed: c,
					unchanged: l
				}));
			}, i.onerror = () => u(i.error), i.onabort = () => u(i.error);
			try {
				let t = i.objectStore($c), n = t.getAllKeys();
				n.onsuccess = () => {
					try {
						let r = new Set(e.plan.rows.map((e) => e.key));
						for (let e of n.result) r.has(String(e)) || (t.delete(e), c++);
						for (let n of e.plan.rows) {
							let e = t.get(n.key);
							e.onsuccess = () => {
								try {
									if (e.result?.dataJson === n.dataJson && e.result?.teamId === n.teamId && e.result?.field === n.field) {
										l++;
										return;
									}
									e.result ? s++ : o++, t.put(n);
								} catch (e) {
									d(e);
								}
							}, e.onerror = () => d(e.error);
						}
						i.objectStore(el).put(cl(e.plan));
					} catch (e) {
						d(e);
					}
				}, n.onerror = () => d(n.error);
			} catch (e) {
				d(e);
			}
		});
		if (!await fl(t, e.plan)) throw Error("La réplica no coincide tras el guardado");
		return Object.freeze({
			status: "verified",
			authoritative: !1,
			records: e.plan.rows.length,
			...n
		});
	} finally {
		t.close();
	}
}
async function ml(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1) throw Error("Inspección de entrenamientos no disponible");
	if (!e.plan.complete) return ol("incomplete", e.plan);
	let t = await ul(e.factory);
	if (!t) return ol("missing", e.plan);
	try {
		return ol(await fl(t, e.plan) ? "verified" : "different", e.plan, e.plan.rows.length);
	} finally {
		t.close();
	}
}
function hl(e) {
	return typeof e?.deleteDatabase == "function" ? new Promise((t, n) => {
		let r = !1, i, a = (e) => {
			r || (r = !0, n(e || Error("No se pudo borrar la réplica")));
		};
		try {
			i = e.deleteDatabase(Zc);
		} catch (e) {
			a(e);
			return;
		}
		i.onsuccess = () => {
			r || (r = !0, t(!0));
		}, i.onerror = () => a(i.error), i.onblocked = () => a(Error("Cierra otras pestañas antes de borrar la réplica"));
	}) : Promise.reject(Error("Borrado no disponible"));
}
// src/state/training-shadow-backup.ts
var gl = (e, t) => Object.prototype.hasOwnProperty.call(e, t), _l = (e) => !!e && typeof e == "object" && !Array.isArray(e), vl = (e, t, n = 0, r) => Object.freeze({
	status: e,
	readOnly: !0,
	authoritative: !1,
	records: n,
	pendingIds: t.pendingIds,
	...r === void 0 ? {} : { json: r }
});
function yl(e, t) {
	return new Promise((n, r) => {
		let i, a, o = [], s = /* @__PURE__ */ new Map(), c = !1, l = !1, u = (e) => {
			c || (c = !0, r(e || Error("Lectura de entrenamientos incompleta")));
		};
		try {
			i = e.transaction(["trainingManifest", "trainingRows"], "readonly");
		} catch (e) {
			r(e);
			return;
		}
		i.onerror = () => u(i.error), i.onabort = () => u(i.error), i.oncomplete = () => {
			c || (c = !0, l ? r(Error("Lectura de entrenamientos fallida")) : n({
				manifest: a,
				keys: o,
				rows: s
			}));
		};
		try {
			let e = i.objectStore("trainingManifest").get("current");
			e.onsuccess = () => {
				a = e.result;
			}, e.onerror = () => {
				l = !0;
			};
			let n = i.objectStore("trainingRows"), r = n.getAllKeys();
			r.onsuccess = () => {
				o = r.result.map(String);
			}, r.onerror = () => {
				l = !0;
			};
			for (let e of t.rows) {
				let t = n.get(e.key);
				t.onsuccess = () => s.set(e.key, t.result), t.onerror = () => {
					l = !0;
				};
			}
		} catch (e) {
			try {
				i.abort();
			} catch {}
			u(e);
		}
	});
}
var bl = (e, t) => _l(e) ? e.schema === 1 && e.pendingIds === 0 && e.totalChars === t.totalChars && JSON.stringify(e.teams) === JSON.stringify(t.teams) && JSON.stringify(e.keys) === JSON.stringify(t.rows.map((e) => e.key)) && JSON.stringify(e.layout) === JSON.stringify(t.layout) : !1;
function xl(e, t) {
	if (e.schema !== 1 || !e.complete) throw Error("Registros de entrenamiento incompletos");
	let n = Object.create(null), r = /* @__PURE__ */ new Set();
	for (let i of e.teams) {
		let a = e.layout[i];
		if (!a || !_l(a.present) || !_l(a.order)) throw Error("Distribución de entrenamiento incompatible");
		let o = Object.create(null);
		for (let e of Qc) {
			if (a.present[e] !== !0) {
				if (a.present[e] !== !1 || gl(a.order, e)) throw Error("Campo de entrenamiento ausente e inconsistente");
				continue;
			}
			let n = a.order[e];
			if (!Array.isArray(n)) throw Error("Orden histórico no disponible");
			let s = [];
			for (let a of n) {
				if (typeof a != "string" || r.has(a)) throw Error("Clave repetida o inválida");
				r.add(a);
				let n;
				try {
					n = JSON.parse(a);
				} catch {
					throw Error("Clave de entrenamiento inválida");
				}
				if (!Array.isArray(n) || n.length !== 3 || n[0] !== i || n[1] !== e || typeof n[2] != "string" || !n[2]) throw Error("Clave de entrenamiento incompatible");
				let o = t.get(a);
				if (!o || o.key !== a || o.teamId !== i || o.field !== e || typeof o.dataJson != "string") throw Error("Registro de entrenamiento ausente");
				let c = JSON.parse(o.dataJson);
				if (!_l(c)) throw Error("Registro de entrenamiento no válido");
				s.push(c);
			}
			Object.defineProperty(o, e, {
				value: s,
				enumerable: !0
			});
		}
		if (a.present.meta === !0) {
			let e = JSON.stringify([
				i,
				"meta",
				"singleton"
			]);
			if (r.has(e)) throw Error("Metadatos duplicados");
			r.add(e);
			let n = t.get(e);
			if (!n || n.key !== e || n.teamId !== i || n.field !== "meta" || typeof n.dataJson != "string") throw Error("Metadatos de entrenamiento ausentes");
			Object.defineProperty(o, "meta", {
				value: JSON.parse(n.dataJson),
				enumerable: !0
			});
		} else if (a.present.meta !== !1) throw Error("Presencia de metadatos inválida");
		Object.defineProperty(n, i, {
			value: o,
			enumerable: !0
		});
	}
	if (r.size !== e.rows.length) throw Error("Hay registros sin correspondencia");
	return Object.freeze(n);
}
function Sl(e, t) {
	let n = JSON.parse(e);
	if (!_l(n) || !_l(n.equiposData)) throw Error("Club original no válido");
	if (JSON.stringify(Object.keys(n.equiposData).sort()) !== JSON.stringify(t.teams)) throw Error("Los equipos originales no coinciden");
	let r = Object.create(null);
	for (let e of t.teams) {
		let t = n.equiposData[e];
		if (!_l(t)) throw Error("Equipo incompatible");
		let i = Object.create(null);
		for (let e of [...Qc, "meta"]) gl(t, e) && Object.defineProperty(i, e, {
			value: t[e],
			enumerable: !0
		});
		Object.defineProperty(r, e, {
			value: i,
			enumerable: !0
		});
	}
	return r;
}
async function Cl(e) {
	if (!e?.factory || typeof e.factory.open != "function" || e.plan?.schema !== 1 || typeof e.originalRaw != "string") throw Error("Recuperación de entrenamientos no disponible");
	let { plan: t } = e;
	if (!t.complete) return vl("incomplete", t);
	try {
		if (JSON.stringify(Sl(e.originalRaw, t)).length > 6e6) throw Error("Datos originales excesivos");
	} catch {
		return vl("different", t);
	}
	let n = await ul(e.factory);
	if (!n) return vl("missing", t);
	try {
		let r = await yl(n, t);
		if (!bl(r.manifest, t) || JSON.stringify([...r.keys].sort()) !== JSON.stringify(t.rows.map((e) => e.key).sort())) return vl("different", t);
		for (let e of t.rows) {
			let n = r.rows.get(e.key);
			if (n?.key !== e.key || n?.teamId !== e.teamId || n?.field !== e.field || n?.dataJson !== e.dataJson) return vl("different", t);
		}
		try {
			let n = xl(t, r.rows), i = Sl(e.originalRaw, t);
			if (JSON.stringify(n) !== JSON.stringify(i)) return vl("different", t);
			let a = JSON.stringify({
				schema: "volley-coach-training-backup",
				version: 1,
				scope: "entrenamientos",
				authoritative: !1,
				exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
				teams: n
			});
			if (a.length > 65e5) throw Error("Exportación de entrenamiento demasiado grande");
			return vl("ready", t, t.rows.length, a);
		} catch {
			return vl("incompatible", t);
		}
	} finally {
		n.close();
	}
}
// src/state/training-shadow-cold-recovery.ts
var wl = "vc20574-training-cold-check-once", Tl = "vc-training-cold-v1", El = 864e5, Dl = (e, t = 0) => Object.freeze({
	status: e,
	records: t,
	readOnly: !0,
	authoritative: !1
});
function Ol(e, t) {
	if (typeof e != "string" || e.length > 512 || !Number.isSafeInteger(t)) return { status: "invalid" };
	let n;
	try {
		n = JSON.parse(e);
	} catch {
		return { status: "invalid" };
	}
	if (!n || typeof n != "object" || Array.isArray(n)) return { status: "invalid" };
	let r = n;
	return r.schema !== Tl || !Number.isSafeInteger(r.createdAt) || !Number.isSafeInteger(r.records) || Number(r.records) < 0 || Number(r.records) > 2e4 || typeof r.digest != "string" || !/^[a-f0-9]{64}$/.test(r.digest) ? { status: "invalid" } : Number(r.createdAt) > t || t - Number(r.createdAt) > El ? { status: "expired" } : {
		status: "valid",
		ticket: r
	};
}
async function kl(e) {
	if (!Number.isSafeInteger(e.now)) throw Error("Fecha de comprobación inválida");
	let t = sl(e.raw, "training-cold-prepare"), n = await Cl({
		factory: e.factory,
		plan: t,
		originalRaw: e.raw
	});
	if (n.status !== "ready") throw Error("Réplica de entrenamientos sin verificar: " + n.status);
	let r = await Lc(e.raw, e.subtle);
	return JSON.stringify({
		schema: Tl,
		createdAt: e.now,
		digest: r,
		records: n.records
	});
}
async function Al(e) {
	let t = Ol(e.ticket, e.now);
	if (t.status !== "valid") return Dl(t.status);
	let n;
	try {
		n = sl(e.raw, "training-cold-verify");
	} catch {
		return Dl("different");
	}
	if (!n.complete) return Dl("incomplete");
	if (n.rows.length !== t.ticket.records || await Lc(e.raw, e.subtle) !== t.ticket.digest) return Dl("different");
	let r = await Cl({
		factory: e.factory,
		plan: n,
		originalRaw: e.raw
	});
	return Dl(r.status === "ready" ? "verified" : r.status, r.records);
}
// src/state/training-shadow-runtime.ts
var jl = "volley-coach-training-shadow-20.5.72", Ml = /* @__PURE__ */ new WeakMap(), Nl = 0, Pl = () => `training-${Date.now().toString(36)}-${(++Nl).toString(36)}`;
function Fl(e) {
	let t = e.document, n = t?.getElementById("vc20572-arm-training"), r = t?.getElementById("vc20572-pause-training"), i = t?.getElementById("vc20572-check-training"), a = t?.getElementById("vc20572-erase-training"), o = t?.getElementById("vc20573-export-training"), s = t?.getElementById("vc20573-export-status"), c = t?.getElementById("vc20574-prepare-training-cold"), l = t?.getElementById("vc20574-verify-training-cold"), u = t?.getElementById("vc20574-cancel-training-cold"), d = t?.getElementById("vc20574-training-cold-status"), f = t?.getElementById("vc20572-training-status");
	if (!n || !r || !i || !a || !f) return null;
	let p = Ml.get(e);
	if (p) return p;
	let m = !1;
	try {
		m = typeof e.indexedDB?.open == "function" && typeof e.indexedDB?.deleteDatabase == "function" && typeof e.localStorage?.getItem == "function";
	} catch {}
	let h = e.navigator?.locks, g = m && typeof h?.request == "function", _ = g && typeof e.crypto?.subtle?.digest == "function" && typeof e.localStorage?.setItem == "function" && typeof e.localStorage?.removeItem == "function", v = !1, y = !1, b = !1, x = !1, S = !1, C = !1, w = !1, T = null, E = null, D = null, O = null, k = (e) => {
		S || (f.textContent = e);
	}, A = (e) => {
		!S && s && (s.textContent = e), k(e);
	}, j = (e) => {
		!S && d && (d.textContent = e), k(e);
	}, M = () => {
		try {
			return e.localStorage.getItem(wl);
		} catch {
			return null;
		}
	}, N = () => {
		n.disabled = !g || v || y || C || w || !!T || !!E || S, r.disabled = !v || S, i.disabled = !m || S || C || w, a.disabled = !g || S || C || w, o && (o.disabled = !g || S || C || w || y);
		let e = !_ || S || w || C || y;
		c && (c.disabled = e || !!M()), l && (l.disabled = e || !M()), u && (u.disabled = e || !M());
	}, P = () => Kc(e, {
		missing: "No existe un guardado local confirmado",
		compact: "No se puede verificar el estado compacto"
	}), F = async () => {
		for (; x || b || O;) O ? await O : await new Promise((e) => setTimeout(e, 0));
	}, I = () => E || (E = (async () => {
		await F();
		let e = T;
		T = null, e?.release(), e && await e.released, E = null, N();
	})(), E), L = async () => {
		await F(), E && await E;
	}, R = () => {
		v = !1, y = !1, D = null, N(), I(), k(b ? "Copia detenida. La operación ya iniciada finalizará antes de liberar el bloqueo." : "Copia de entrenamientos desactivada. El guardado original continúa activo.");
	}, ee = async () => {
		if (!(b || S || !v)) {
			b = !0;
			try {
				for (; v && D !== null;) {
					let t = D;
					if (D = null, P() !== t) throw Error("El club cambió antes de escribir");
					let n = sl(t, Pl());
					if (!n.complete) throw Error(`Entrenamientos sin identidad: ${n.pendingIds}`);
					let r = await pl({
						factory: e.indexedDB,
						plan: n
					});
					if (P() !== t) throw Error("El club cambió durante la comparación");
					k(`Copia verificada: ${r.records} registros de entrenamiento; ${r.added} nuevos, ${r.changed} modificados, ${r.removed} eliminados de la réplica. El club original no cambia.`);
				}
			} catch {
				v = !1, D = null, k("Copia detenida: IDs ausentes o duplicados, datos modificados o fallo de IndexedDB. No se ha modificado el club. Comprueba el guardado principal antes de continuar.");
			} finally {
				b = !1, O = null, N(), v || I();
			}
		}
	}, z = () => {
		x || b || S || !v || (x = !0, setTimeout(() => {
			x = !1, v && !S && (O = ee());
		}, 0));
	}, te = (e) => {
		v && !S && (typeof e != "string" || !e || e.length > 12e6 ? (R(), k("Copia detenida: guardado principal fuera de los límites de ensayo.")) : (D = e, z()));
	}, ne = async () => {
		if (!g || S || v || y || T || E || C || w) throw Error("Copia de entrenamientos no disponible o bloqueada");
		let e = P(), t = sl(e, Pl());
		if (!t.complete) throw Error(`Hay ${t.pendingIds} entrenamientos con IDs pendientes`);
		y = !0, N();
		try {
			let t = await Q(h, jl);
			if (!t) throw Error("Otra pestaña usa la copia de entrenamientos");
			if (S || !y) {
				t.release(), await t.released;
				return;
			}
			if (T = t, P() !== e) throw Error("El club cambió mientras se solicitaba el bloqueo");
			v = !0, k("Guardando entrenamientos en paralelo. Solo lectura para la aplicación."), te(e);
		} catch (e) {
			if (v = !1, D = null, T) {
				let e = T;
				T = null, e.release(), await e.released;
			}
			throw e;
		} finally {
			y = !1, N();
		}
	}, re = async () => {
		if (!m || S || C || w) throw Error("Inspección no disponible");
		await F();
		let t = P(), n = sl(t, Pl()), r = await ml({
			factory: e.indexedDB,
			plan: n
		});
		if (P() !== t) return k("El club cambió durante la lectura: repite la prueba."), Object.freeze({
			...r,
			status: "different"
		});
		let i = {
			verified: `Coinciden ${r.records} registros con el último guardado local; no implica sincronización entre dispositivos.`,
			missing: "Todavía no existe réplica de entrenamientos.",
			different: "La réplica y los entrenamientos guardados no coinciden. No se restauró nada.",
			incomplete: `Hay ${r.pendingIds} registros sin identidad fiable; no se escribió ni certificó la réplica.`
		};
		return k(i[r.status]), r;
	}, B = async () => {
		if (!g || S || C || w) throw Error("Borrado no disponible");
		R(), await L();
		let t = await Q(h, jl);
		if (!t) throw Error("Otra pestaña tiene activada la réplica");
		try {
			let t = await hl(e.indexedDB);
			return k("Eliminada solo la réplica de entrenamientos. El club original, el vídeo y el scouting siguen intactos."), t;
		} finally {
			t.release(), await t.released;
		}
	}, V = async () => {
		if (!g || S || C || y || w) throw Error("Exportación no disponible");
		C = !0, N();
		try {
			R(), await L();
			let t = await Q(h, jl);
			if (!t) throw Error("Otra pestaña tiene activada la copia de entrenamientos");
			try {
				let t = P(), n = sl(t, Pl()), r = await Cl({
					factory: e.indexedDB,
					plan: n,
					originalRaw: t
				});
				if (P() !== t) return A("El club original cambió durante la reconstrucción: se ha cancelado la descarga."), Object.freeze({
					...r,
					status: "different",
					json: void 0
				});
				let i = {
					ready: `Exportación verificada: ${r.records} registros de entrenamiento coinciden exactamente con el último guardado local. La descarga no modifica el club.`,
					missing: "No existe réplica de entrenamientos para exportar. Actívala y compruébala primero.",
					different: "La réplica o su orden difieren del guardado principal. No se permite descargar datos antiguos.",
					incomplete: `Exportación bloqueada: ${r.pendingIds} registros sin identidad estable. No se inventan IDs.`,
					incompatible: "No se pudo reconstruir de forma íntegra la copia: datos o estructura incompatibles."
				};
				return A(i[r.status]), r;
			} finally {
				t.release(), await t.released;
			}
		} finally {
			C = !1, N();
		}
	}, H = async () => {
		if (!_ || S || w || C || y || M()) throw Error("Prueba pendiente o no disponible");
		w = !0, N();
		try {
			R(), await L();
			let t = await Q(h, jl);
			if (!t) throw Error("Otra pestaña utiliza la réplica de entrenamientos");
			try {
				let t = P(), n = await kl({
					raw: t,
					factory: e.indexedDB,
					subtle: e.crypto.subtle,
					now: Date.now()
				});
				if (P() !== t) throw Error("El club cambió durante la comprobación");
				if (M()) throw Error("Ya existe otra prueba pendiente");
				e.localStorage.setItem(wl, n), j("Prueba preparada. Cierra todas las pestañas y vuelve a abrir Volley Coach; después pulsa «Verificar». El marcador no contiene entrenamientos.");
			} finally {
				t.release(), await t.released;
			}
		} finally {
			w = !1, N();
		}
	}, ie = async () => {
		if (!_ || S || w || C || y || !M()) throw Error("No existe una prueba pendiente");
		w = !0, N();
		try {
			R(), await L();
			let t = await Q(h, jl);
			if (!t) throw Error("Otra pestaña utiliza la réplica; se conserva el marcador");
			try {
				let t = M();
				if (!t) throw Error("Desapareció la prueba pendiente");
				let n = P(), r = await Al({
					ticket: t,
					raw: n,
					factory: e.indexedDB,
					subtle: e.crypto.subtle,
					now: Date.now()
				});
				P() !== n && (r = Object.freeze({
					...r,
					status: "different"
				})), M() === t && e.localStorage.removeItem(wl);
				let i = {
					verified: `Verificación posterior a la reapertura: ${r.records} registros coinciden. No demuestra resistencia a un apagón o cierre forzado.`,
					missing: "No existe ya la réplica de entrenamientos. No se ha restaurado nada.",
					different: "Los entrenamientos del guardado original ya no coinciden. No se ha restaurado nada.",
					incomplete: "La comprobación no puede certificarse: faltan IDs estables.",
					incompatible: "La réplica no puede reconstruirse íntegramente; no se ha restaurado nada.",
					expired: "Marcador caducado. Prepara una prueba nueva.",
					invalid: "Marcador inválido. No se ha modificado el club."
				};
				return j(i[r.status]), r;
			} finally {
				t.release(), await t.released;
			}
		} finally {
			w = !1, N();
		}
	}, ae = async () => {
		if (!_ || S || w || C || y) throw Error("Cancelación no disponible");
		e.localStorage.removeItem(wl), j("Prueba cancelada: solo se eliminó el marcador. No se borraron entrenamientos ni copias."), N();
	}, oe = () => {
		e.confirm("Esta prueba creará una copia local adicional de los entrenamientos. ¿Has descargado antes una copia JSON completa y quieres activarla solo durante esta sesión?") && ne().catch((e) => k(`No se activó la réplica: ${e instanceof Error ? e.message : "revisa los IDs y las pestañas"}.`));
	}, se = () => R(), ce = () => {
		re().catch(() => k("No se pudieron comprobar los entrenamientos. El club no se modificó."));
	}, le = () => {
		e.confirm("¿Eliminar SOLO la base experimental de entrenamientos? El club real y la copia de jugadores no se tocarán.") && B().catch(() => k("No se eliminó la réplica. Comprueba que las otras pestañas estén cerradas."));
	}, ue = () => {
		e.confirm("Esta exportación contiene información de sesiones y posibles datos personales de participantes. ¿Descargar una copia JSON verificada y guardarla en un lugar protegido?") && V().then((e) => {
			if (e.status !== "ready" || !e.json) return;
			let n = new Blob([e.json], { type: "application/json;charset=utf-8" }), r = URL.createObjectURL(n);
			try {
				let e = t.createElement("a");
				e.href = r, e.download = "Volley_Coach_Entrenamientos_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json", e.click();
			} finally {
				setTimeout(() => URL.revokeObjectURL(r), 1e3);
			}
		}).catch(() => A("La exportación no pudo verificarse. No se ha descargado ni modificado ningún entrenamiento."));
	}, de = () => {
		e.confirm("La prueba guardará solo una huella digital y el número de entrenamientos. ¿Prepararla para verificar tras cerrar y volver a abrir la aplicación?") && H().catch((e) => j(`No se preparó la prueba: ${e instanceof Error ? e.message : "fallo al verificar"}.`));
	}, fe = () => {
		ie().catch((e) => j(`Prueba detenida: ${e instanceof Error ? e.message : "no se pudo verificar"}. El marcador se conserva si la base estaba bloqueada.`));
	}, pe = () => {
		ae().catch(() => j("No se pudo cancelar la prueba."));
	}, me = (e) => {
		e.key === "volleyCoachStateV43" && (v || y) && (R(), k("Copia detenida: otra pestaña modificó el guardado principal. Comprueba antes de reactivarla."));
	}, he = () => {
		(v || y) && R();
	};
	n.addEventListener("click", oe), r.addEventListener("click", se), i.addEventListener("click", ce), a.addEventListener("click", le), o?.addEventListener("click", ue), c?.addEventListener("click", de), l?.addEventListener("click", fe), u?.addEventListener("click", pe), e.addEventListener?.("storage", me), e.addEventListener?.("pagehide", he);
	let ge = Object.freeze({
		VERSION: "20.5.72",
		manualOnly: !0,
		authoritative: !1,
		enabled: () => v,
		arm: ne,
		pause: R,
		onConfirmedWrite: te,
		inspect: re,
		erase: B,
		backup: V,
		prepareCold: H,
		verifyCold: ie,
		cancelCold: ae,
		whenIdle: L,
		dispose() {
			S || (R(), S = !0, n.removeEventListener("click", oe), r.removeEventListener("click", se), i.removeEventListener("click", ce), a.removeEventListener("click", le), o?.removeEventListener("click", ue), c?.removeEventListener("click", de), l?.removeEventListener("click", fe), u?.removeEventListener("click", pe), e.removeEventListener?.("storage", me), e.removeEventListener?.("pagehide", he), N(), Ml.delete(e), e.VC_TRAINING_SHADOW_20572 === ge && delete e.VC_TRAINING_SHADOW_20572);
		}
	});
	return Ml.set(e, ge), e.VC_TRAINING_SHADOW_20572 = ge, k(g ? "Réplica de entrenamientos apagada. Requiere IDs únicos y activación manual." : "Para escribir la réplica se necesitan IndexedDB y Web Locks. No se activa automáticamente."), d && (d.textContent = M() ? "Hay una prueba pendiente. Pulsa «Verificar tras volver a abrir» o cancélala." : "Sin prueba pendiente. Primero activa, comprueba y prepara la réplica."), N(), ge;
}
// src/training/planning-core.ts
function Il(e = /* @__PURE__ */ new Date()) {
	let t = new Date(e);
	return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
function Ll(e) {
	let t = new Date(e), n = (t.getDay() + 6) % 7;
	return t.setDate(t.getDate() - n), t.setHours(0, 0, 0, 0), t;
}
function Rl(e) {
	return (e || []).reduce((e, t) => e + (Number(t.tiempo) || 0), 0);
}
function zl(e, t, n) {
	return e.realizado ? {
		clase: "done",
		texto: "Realizado"
	} : Number(t) === Number(e.id) ? {
		clase: "editing",
		texto: "En edición"
	} : e.historialId ? {
		clase: "pending",
		texto: "En Historial · pendiente de marcar"
	} : e.fecha !== void 0 && e.fecha !== null && e.fecha <= n ? {
		clase: "pending",
		texto: "Pendiente"
	} : {
		clase: "future",
		texto: "Planificado"
	};
}
// src/training/planning-runtime.ts
var Bl = /* @__PURE__ */ new WeakMap();
function Vl(e) {
	let t = Bl.get(e);
	if (t) return t;
	let n = Object.freeze({
		VERSION: "20.5.74",
		pureOnly: !0,
		classifyPlan: zl,
		formatLocalDate: Il,
		startOfWeek: Ll,
		totalMinutes: Rl
	});
	return Bl.set(e, n), e.VC_TRAINING_PLANNING_20574 ||= n, n;
}
// src/domain/rally-shadow-runtime.ts
function Hl(e) {
	let t = e.document, n = t.getElementById("v11-management");
	if (!n) return null;
	if (e.VC_SHADOW_20515) return e.VC_SHADOW_20515;
	let r = to();
	r.observe(T(e));
	let i = (e, n = "", r = "") => {
		let i = t.createElement(e);
		return i.className = n, i.textContent = r, i;
	}, a = i("section", "vc20515-shadow");
	a.id = "vc20515-shadow";
	let o = i("div", "vc20515-heading"), s = i("div");
	s.append(i("small", "", "COMPARADOR PASIVO · V20.5.15"), i("h3", "", "Contraste de puntos y deshacer")), o.append(s, i("span", "", "Solo lectura"));
	let c = i("p", "", "Escucha los cambios del motor original y contrasta el último rally con las reglas TypeScript. No interviene en el registro ni en la sincronización."), l = i("p", "vc20515-status", "Esperando nuevos rallies");
	l.setAttribute("role", "status");
	let u = i("div", "vc20515-stats"), d = /* @__PURE__ */ new Map();
	for (let [e, t] of [
		["observed", "Operaciones comparadas"],
		["agree", "Coincidencias"],
		["difference", "Diferencias"],
		["unverified", "Sin verificar"],
		["skipped", "Cambios omitidos"]
	]) {
		let n = i("div");
		n.append(i("small", "", t));
		let r = i("strong", "", "0");
		d.set(e, r), n.append(r), u.append(n);
	}
	let f = i("div", "vc20515-actions"), p = i("button", "", "Actualizar informe");
	p.type = "button";
	let m = i("button", "", "Limpiar contadores");
	m.type = "button", f.append(p, m);
	let h = i("div", "vc20515-recent"), g = {
		score: "Marcador",
		service: "Saque",
		rotation: "Rotación",
		set: "Set",
		match: "Partido",
		actions: "Acciones",
		lineup: "Alineación",
		video: "Vídeo",
		"missing-data": "Datos insuficientes",
		"not-native-undo": "Deshacer no confirmado"
	}, _ = {
		agree: "Coincide",
		difference: "Diferencia",
		unverified: "Sin verificar"
	};
	a.append(o, c, l, u, f, i("h4", "", "Últimas comprobaciones a revisar"), h, i("p", "vc20515-note", "Solo compara nuevos cambios observados desde que abriste la aplicación. Las correcciones, los cambios de partido y los saltos de historial se omiten; una diferencia no demuestra un problema de nube."));
	let v = t.getElementById("vc2059-observable") || t.getElementById("vc2057-committed");
	v?.parentNode === n ? v.insertAdjacentElement("afterend", a) : n.append(a);
	let y = !1, b = !1, x = null, S = () => {
		if (y) return;
		let e = r.snapshot(), t = e.counters;
		a.dataset.state = t.difference ? "review" : t.unverified ? "partial" : "available", l.textContent = t.observed ? t.difference ? `${t.difference} diferencias para revisar` : t.unverified ? `${t.unverified} operaciones sin datos suficientes` : `${t.agree} operaciones coincidentes` : "Esperando nuevos rallies confirmados";
		for (let [e, n] of d) {
			let r = String(t[e]);
			n.textContent !== r && (n.textContent = r);
		}
		if (h.replaceChildren(), !e.recent.length) h.append(i("p", "", "Sin incidencias registradas en esta sesión."));
		else for (let t of e.recent.slice(-6).reverse()) {
			let e = i("div", "vc20515-finding"), n = t.operation === "point" ? "Punto" : "Deshacer";
			e.append(i("strong", "", `${n} · ${_[t.verdict]}`), i("span", "", t.areas.map((e) => g[e] || e).join(", "))), h.append(e);
		}
	}, C = () => {
		y || (r.observe(T(e)), n.classList.contains("active") && S());
	}, w = () => {
		y || b || (b = !0, x = e.setTimeout(() => {
			b = !1, x = null, C();
		}, 0));
	}, E = () => {}, D = !1;
	if (e.VC_STATE_2059) E = e.VC_STATE_2059.subscribe("change", w);
	else {
		D = !0, t.addEventListener("vc:matchstatechange", w);
		try {
			let t = (e.MatchState || e.VC_MATCH_STATE)?.subscribe?.(w);
			typeof t == "function" && (E = t);
		} catch {}
	}
	p.addEventListener("click", S), m.addEventListener("click", () => {
		r.clear(), S();
	});
	let O = typeof MutationObserver == "function" ? new MutationObserver(() => {
		n.classList.contains("active") && S();
	}) : null;
	O?.observe(n, {
		attributes: !0,
		attributeFilter: ["class"]
	}), n.classList.contains("active") && S();
	let k = Object.freeze({
		version: "20.5.15",
		readOnly: !0,
		getReport: r.snapshot,
		clearReport() {
			r.clear(), S();
		},
		dispose() {
			y || (y = !0, x !== null && e.clearTimeout(x), x = null, b = !1, O?.disconnect(), E(), D && t.removeEventListener("vc:matchstatechange", w), r.dispose(), a.remove(), e.VC_SHADOW_20515 === k && delete e.VC_SHADOW_20515);
		}
	});
	return e.VC_SHADOW_20515 = k, k;
}
// src/domain/multi-device-validation.ts
var Ul = "20.1.2", Wl = "vc-multi-device-validation", Gl = (e) => String(e ?? "").trim(), Kl = (e) => {
	let t = Number(e);
	return Number.isSafeInteger(t) && t >= 0 ? t : 0;
}, ql = (e) => {
	let t = Gl(e);
	return /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(t) && Number.isFinite(Date.parse(t)) ? t : "";
};
function Jl({ cloud: t = {}, device: n = {}, journal: r = {}, now: i = Date.now() } = {}) {
	let a = e(t) || {}, o = e(n) || {}, s = e(r) || {};
	return {
		schema: Wl,
		version: Ul,
		createdAt: new Date(i).toISOString(),
		connected: !!a.connected,
		dirty: !!a.dirty,
		blocked: !!a.blockedReason,
		realtimeSubscribed: o.realtimeState === "SUBSCRIBED",
		lastReadAt: Kl(a.lastReadAt),
		lastWriteAt: Kl(a.lastWriteAt),
		lastReadErrorAt: Kl(a.lastReadErrorAt),
		lastObservedRemoteStamp: ql(a.lastObservedRemoteStamp),
		lastAppliedRemoteStamp: ql(a.lastAppliedRemoteStamp),
		lastConfirmedWriteStamp: ql(a.lastConfirmedWriteStamp),
		pendingJournal: typeof s.pendingCount == "number" ? Kl(s.pendingCount) : null,
		journalError: !!s.lastError,
		warning: "Mismo origen y cuenta deben comprobarse manualmente. La igualdad de marcas CAS no verifica contenido ni entrega de vídeo."
	};
}
function Yl(t) {
	let n = e(typeof t == "string" ? JSON.parse(t) : t);
	if (!n || n.schema !== "vc-multi-device-validation" || n.version !== "20.1.2") throw Error("Informe incompatible: deben ser diagnósticos V20.1.2.");
	if (!Number.isFinite(Date.parse(String(n.createdAt)))) throw Error("Informe sin fecha válida.");
	for (let e of [
		"connected",
		"dirty",
		"blocked",
		"realtimeSubscribed"
	]) if (typeof n[e] != "boolean") throw Error("Campo inválido: " + e);
	if (n.pendingJournal !== null && (!Number.isInteger(n.pendingJournal) || Number(n.pendingJournal) < 0)) throw Error("Diario inválido.");
	return Jl({
		cloud: n,
		device: { realtimeState: n.realtimeSubscribed ? "SUBSCRIBED" : "" },
		journal: {
			pendingCount: n.pendingJournal,
			lastError: n.journalError
		},
		now: Date.parse(String(n.createdAt))
	});
}
function Xl(e, t) {
	let n = Yl(e), r = Yl(t), i = (e) => e.connected && !e.dirty && !e.blocked && !e.journalError && e.pendingJournal === 0;
	if (!i(n) || !i(r)) return {
		status: "review",
		message: "Alguno de los dispositivos tiene cambios pendientes, está bloqueado o no puede comprobar su diario. No se confirma una entrega."
	};
	let a = [];
	return n.lastConfirmedWriteStamp && n.lastConfirmedWriteStamp === r.lastAppliedRemoteStamp && a.push("La versión subida por el primer dispositivo figura como procesada en el segundo."), r.lastConfirmedWriteStamp && r.lastConfirmedWriteStamp === n.lastAppliedRemoteStamp && a.push("La versión subida por el segundo dispositivo figura como procesada en el primero."), a.length ? {
		status: "matched",
		message: a.join(" ") + " Comparación de marcas, no del contenido ni prueba de la versión más reciente."
	} : {
		status: "unproven",
		message: "No hay una marca de subida de un dispositivo que coincida con una versión procesada en el otro. Realiza una edición de prueba y comprueba ambos informes."
	};
}
// src/domain/multi-device-runtime.ts
var Zl = /* @__PURE__ */ new WeakMap(), Ql = Object.freeze({
	VERSION: Ul,
	SCHEMA: Wl,
	report: Jl,
	parseReport: Yl,
	compareReports: Xl,
	mount: eu
});
function $l(e) {
	return e.VC_SYNC_2012 = Ql, Ql;
}
function eu(e) {
	let t = Zl.get(e);
	if (t) return t;
	let n = e.document;
	if (!n) return null;
	let r = (e) => n.getElementById(e), i = (e, t = "") => {
		let r = n.createElement(e);
		return r.textContent = t, r;
	}, a = null, o = !1, s = !1, c = !1, l = null, u = "", d = null, f = async () => {
		let t = e.VC_V962_CLOUD_EFFICIENT?.diagnostics?.() || {}, n = e.VC_DEVICE_SYNC?.diagnostics?.() || {}, r = e.VC_V962_CLOUD_EFFICIENT?.getAccountId?.() || "";
		return Jl({
			cloud: t,
			device: n,
			journal: await e.VC_SYNC_2011_JOURNAL?.inspect?.(r) || {
				pendingCount: null,
				lastError: "Diario sin comprobar"
			}
		});
	}, p = async () => {
		if (!(s || c || !v())) {
			c = !0;
			try {
				let e = await f();
				if (s) return;
				let t = (e, t) => {
					let n = r(e);
					n && n.textContent !== t && (n.textContent = t);
				};
				t("vc2012-observed", e.lastObservedRemoteStamp || "Sin lectura confirmada"), t("vc2012-applied", e.lastAppliedRemoteStamp || "Sin recepción procesada"), t("vc2012-uploaded", e.lastConfirmedWriteStamp || "Sin subida confirmada"), t("vc2012-pending", e.pendingJournal === null ? "Sin comprobar" : String(e.pendingJournal));
				let n = l ? Xl(e, l) : null, i = r("vc2012-feedback");
				i && (i.textContent = n ? n.message : u || "Sin comparación. No se han modificado datos.", i.dataset.status = n?.status || "idle");
			} catch {
				if (!s) {
					let e = r("vc2012-feedback");
					e && (e.textContent = "No se pudo leer el estado de validación. Comprueba la conexión y el diario.");
				}
			} finally {
				c = !1;
			}
		}
	}, m = () => void p(), h = async () => {
		if (!s) {
			try {
				let t = JSON.stringify(await f(), null, 2);
				if (s) return;
				let r = URL.createObjectURL(new Blob([t], { type: "application/json" })), i = n.createElement("a");
				i.href = r, i.download = "volley-coach-validacion-dispositivo-v20.1.2.json", n.body.append(i), i.click(), i.remove(), e.setTimeout(() => URL.revokeObjectURL(r), 5e3), u = "Informe descargado. Conserva una copia en cada dispositivo.";
			} catch {
				u = "No se pudo descargar el informe. Comprueba el diario local.";
			}
			p();
		}
	}, g = () => void h(), _ = async (e) => {
		if (s) return;
		let t = e.target?.files?.[0];
		if (t) {
			if (t.size > 65536) u = "Archivo demasiado grande para un informe de validación.", p();
			else {
				try {
					l = Yl(await t.text()), u = "Informe del segundo dispositivo cargado para comparar.";
				} catch {
					l = null, u = "El archivo no es un informe V20.1.2 válido.";
				}
				p();
			}
		}
	};
	function v() {
		if (s) return !1;
		if (a?.isConnected) return !0;
		let e = r("vc2012-multi-validation");
		if (e) return a = e, o = !1, !0;
		let t = r("vc16040-sync-modal")?.querySelector(".vc16040-card");
		if (!t) return !1;
		a = i("section"), a.id = "vc2012-multi-validation", a.className = "vc2012-validation", a.innerHTML = "<div class=\"vc2012-heading\"><div><small>V20.1.2 · VALIDACIÓN PC + MÓVIL</small><h3>Comprobar la entrega entre dispositivos</h3></div><span>Solo lectura</span></div>\n    <p>Supabase debe confirmar el envío y el otro dispositivo debe aplicar la misma versión. Realtime conectado no demuestra la recepción.</p>\n    <div class=\"vc2012-versions\"><div><span>Última versión vista en la nube</span><b id=\"vc2012-observed\">—</b></div><div><span>Última versión procesada aquí</span><b id=\"vc2012-applied\">—</b></div><div><span>Última versión subida aquí</span><b id=\"vc2012-uploaded\">—</b></div><div><span>Diario local pendiente</span><b id=\"vc2012-pending\">—</b></div></div>\n    <p class=\"vc2012-instructions\">1. Usa un scouting de prueba. 2. Edita y sincroniza en PC. 3. Abre el mismo partido en móvil y comprueba la edición. 4. Descarga un informe en cada dispositivo. 5. Importa aquí el del otro dispositivo para comparar las versiones.</p>\n    <div class=\"vc2012-actions\"><button id=\"vc2012-export\" type=\"button\">Descargar informe local</button><label class=\"vc2012-import\">Comparar con informe del otro dispositivo<input id=\"vc2012-file\" type=\"file\" accept=\".json,application/json\"/></label><button id=\"vc2012-refresh\" type=\"button\">Actualizar estado</button></div>\n    <p id=\"vc2012-feedback\" class=\"vc2012-result\" role=\"status\">Sin comparación. No se han modificado datos.</p>\n    <p class=\"vc2012-privacy\">No incluye nombres, scoutings, IDs, claves ni vídeos. Comprueba que ambos dispositivos usan la misma cuenta. Un informe no reemplaza la prueba con dos dispositivos físicos.</p>", o = !0;
		let n = r("vc2011-journal-panel") || r("vc200-sync-reliability");
		return n?.parentNode ? n.insertAdjacentElement("afterend", a) : t.appendChild(a), r("vc2012-refresh")?.addEventListener("click", m), r("vc2012-export")?.addEventListener("click", g), r("vc2012-file")?.addEventListener("change", _), !0;
	}
	let y = () => void p(), b = (t) => {
		t.target?.closest?.("#vc154-presence-button,#vc16040-sync-modal") && e.setTimeout(() => void p(), 20);
	}, x = () => {
		if (!s) {
			if (p(), !a && typeof MutationObserver == "function" && n.body) {
				let e = new MutationObserver(() => {
					v() && (d?.disconnect(), d = null, p());
				});
				d = e, e.observe(n.body, {
					childList: !0,
					subtree: !0
				});
			}
			e.addEventListener("vc200:sync-state", y), e.addEventListener("vc2011:journal", y), n.addEventListener("click", b, !0);
		}
	}, S = !1;
	n.readyState === "loading" ? (S = !0, n.addEventListener("DOMContentLoaded", x, { once: !0 })) : x();
	let C = Object.freeze({
		version: "20.5.21",
		readOnly: !0,
		refresh: p,
		dispose() {
			s || (s = !0, S && n.removeEventListener("DOMContentLoaded", x), d?.disconnect(), d = null, e.removeEventListener("vc200:sync-state", y), e.removeEventListener("vc2011:journal", y), n.removeEventListener("click", b, !0), r("vc2012-refresh")?.removeEventListener("click", m), r("vc2012-export")?.removeEventListener("click", g), r("vc2012-file")?.removeEventListener("change", _), o && a?.remove(), a = null, l = null, Zl.delete(e));
		}
	});
	return Zl.set(e, C), C;
}
// src/video/library-health.ts
var tu = "19.2.5", nu = "VolleyCoachRecordingsV770", ru = 1048576, iu = (e) => {
	let t = Number(e);
	return Number.isFinite(t) && t >= 0 ? t >= 1073741824 ? (t / 1073741824).toFixed(2) + " GB" : (t / ru).toFixed(1) + " MB" : "—";
}, au = (e) => e?.training ? "training" : e?.match ? "matches" : "unlinked", ou = (e) => au(e) === "training" ? `Entrenamiento · ${e.training?.team || "Equipo"}` : au(e) === "matches" ? `Partido · ${e.match?.opponent || "Rival"}` : "Sin vincular";
function su(e, t = 35e5) {
	let n = Number(e?.quota), r = Number(e?.usage);
	if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(r) || r < 0) return {
		known: !1,
		free: null,
		risk: "unknown",
		minutes: null
	};
	let i = Math.max(0, n - r), a = i < 150 * ru ? "critical" : i < 500 * ru || i / n < .1 ? "low" : "ok", o = Number(t) > 0 ? Number(t) : 35e5;
	return {
		known: !0,
		free: i,
		quota: n,
		used: r,
		risk: a,
		minutes: Math.floor(i / (o / 8 * 1.15) / 60)
	};
}
function cu(e, t) {
	let n = 0, r = null, i = -1;
	for (let t of e) {
		if (!Number.isSafeInteger(t) || t < 0) {
			r === null && (r = n);
			break;
		}
		t !== i + 1 && r === null && (r = i + 1), i = t, n++;
	}
	let a = Number.isSafeInteger(Number(t?.chunkCount)) && Number(t?.chunkCount) > n;
	return {
		count: n,
		firstGap: r,
		missingExpected: a,
		contiguous: r === null && !a
	};
}
function lu(e, t, n) {
	return e ? String(e.id) === String(n || "") && n ? {
		status: "active",
		text: "REC en curso; comprobar después de detener"
	} : e.mode === "disk" ? {
		status: "external",
		text: "Archivo externo: verificar su existencia y reproducción manualmente"
	} : !t || typeof t.count != "number" ? {
		status: "unknown",
		text: "Verificación no ejecutada"
	} : t.count === 0 ? {
		status: "empty",
		text: "No hay fragmentos recuperables"
	} : t.contiguous ? e.completed ? {
		status: "available",
		text: `${t.count} fragmentos continuos. La integridad estructural no garantiza que el códec se reproduzca.`
	} : {
		status: "recoverable",
		text: `Sesión interrumpida · ${t.count} fragmentos continuos recuperables; comprobar reproducción tras exportar`
	} : {
		status: "damaged",
		text: `Fragmentos discontinuos (primer hueco: ${t.firstGap ?? "sin identificar"}). No borrar; intentar recuperación técnica.`
	} : {
		status: "missing",
		text: "Sesión no disponible"
	};
}
async function uu(e, t, n) {
	if (!e) throw Error("Selecciona una grabación.");
	if (!t || !n) throw Error("Este navegador no permite inspeccionar IndexedDB.");
	let r = await new Promise((e, n) => {
		let r = t.open(nu, 1);
		r.onsuccess = () => e(r.result), r.onerror = () => n(r.error || Error("No se puede abrir la videoteca")), r.onupgradeneeded = () => {
			r.transaction?.abort();
		};
	});
	try {
		return await new Promise((t, i) => {
			let a = 0, o = null, s = -1, c = r.transaction("chunks", "readonly"), l = c.objectStore("chunks").index("sessionId").openKeyCursor(n.only(String(e)));
			l.onsuccess = () => {
				let t = l.result;
				if (!t) return;
				let n = String(t.primaryKey), r = String(e) + ":", i = n.startsWith(r) ? n.slice(r.length) : "", c = /^\d+$/.test(i) ? Number(i) : NaN;
				Number.isSafeInteger(c) && c === s + 1 || o !== null || (o = s + 1), s = c, a++, t.continue();
			}, l.onerror = () => i(l.error || Error("Error leyendo índices de fragmentos")), c.oncomplete = () => t({
				count: a,
				firstGap: o,
				contiguous: o === null
			}), c.onerror = () => i(c.error || Error("Error consultando la videoteca")), c.onabort = () => i(c.error || Error("La inspección ha sido cancelada"));
		});
	} finally {
		r.close();
	}
}
var du = /* @__PURE__ */ new WeakSet();
function fu(e) {
	let t = e.document;
	if (!t) return !1;
	if (du.has(e)) return !0;
	du.add(e);
	let n = 0;
	function r() {
		let n = t.getElementById("vc183-library-heading"), r = t.getElementById("scout-video-hub");
		if (!n || !r || typeof e.VC_RECORDING_PRO?.list != "function") return !1;
		if (t.getElementById("vc1925-health")) return !0;
		let i = t.createElement("section");
		i.id = "vc1925-health", i.setAttribute("aria-label", "Estado y recuperación de la videoteca"), i.innerHTML = "<div class=\"vc1925-heading\"><strong>Salud de la videoteca</strong><span id=\"vc1925-storage\">Comprobar almacenamiento</span></div><p id=\"vc1925-help\">Los vídeos permanecen en este dispositivo. Haz una copia exportando los archivos importantes.</p><div class=\"vc1925-actions\"><button type=\"button\" id=\"vc1925-refresh\">Comprobar espacio</button><button type=\"button\" id=\"vc1925-persist\">Proteger almacenamiento</button><label>Grabación a verificar <select id=\"vc1925-select\"><option value=\"\">Selecciona una grabación</option></select></label><button type=\"button\" id=\"vc1925-verify\">Verificar fragmentos</button></div><p id=\"vc1925-result\" role=\"status\" aria-live=\"polite\">Elige una grabación para comprobar que sus fragmentos están presentes y ordenados.</p>", n.appendChild(i);
		let a = (e) => t.getElementById(e), o = [], s = !1, c = null, l = (e, t = !1) => {
			let n = a("vc1925-result");
			n && (n.textContent = String(e), n.dataset.error = t ? "true" : "false");
		};
		async function u() {
			if (s) return !1;
			s = !0;
			try {
				o = await e.VC_RECORDING_PRO.list();
				let n = a("vc1925-select"), r = n.value;
				n.replaceChildren();
				let i = t.createElement("option");
				i.value = "", i.textContent = "Selecciona una grabación", n.append(i);
				for (let e of o) {
					let r = t.createElement("option");
					r.value = String(e.id), r.textContent = `${e.filename || e.id} · ${ou(e)} · ${e.completed ? "Finalizada" : "Interrumpida"}`, n.append(r);
				}
				o.some((e) => String(e.id) === r) && (n.value = r);
				let s = null;
				try {
					s = await e.navigator?.storage?.estimate?.() ?? null;
				} catch {}
				let u = su(s, e.vcRecordingDiagnostics?.()?.recordingBitrate), d = !1;
				try {
					d = !!await e.navigator?.storage?.persisted?.();
				} catch {}
				return a("vc1925-storage").textContent = u.known ? `${iu(u.free)} libres · ${u.minutes} min aprox. · ${d ? "Protegido" : "Sin protección garantizada"}` : `Cuota desconocida · ${d ? "Protegido" : "Sin protección garantizada"}`, a("vc1925-storage").dataset.level = u.risk, a("vc1925-help").textContent = `${o.length} sesiones locales · ${o.filter((e) => !e.completed).length} interrumpidas · ${o.filter((e) => e.mode === "disk").length} guardadas en disco externo. Los vídeos no se sincronizan automáticamente.`, u.risk === "critical" && l("Espacio disponible crítico: exporta grabaciones y no empieces REC recuperable sin liberar espacio.", !0), c = {
					count: o.length,
					storage: u,
					persisted: d
				}, !0;
			} catch (e) {
				return l("No se pudo consultar la videoteca: " + String(e instanceof Error ? e.message : e), !0), !1;
			} finally {
				s = !1;
			}
		}
		async function d() {
			if (s) return !1;
			let t = a("vc1925-select").value, n = o.find((e) => String(e.id) === String(t));
			if (!n) return l("Selecciona una grabación.", !0), !1;
			let r = e.vcRecordingDiagnostics?.()?.active ? e.vcRecordingDiagnostics?.()?.sessionId : null;
			if (n.mode === "disk" || String(t) === String(r || "")) {
				let e = lu(n, null, r);
				return l(e.text, e.status === "active"), !1;
			}
			s = !0, l("Comprobando los índices de fragmentos sin cargar el vídeo en memoria…");
			try {
				let i = await uu(t, e.indexedDB, e.IDBKeyRange), a = {
					...i,
					missingExpected: Number(n.chunkCount || 0) > i.count
				};
				a.contiguous = a.contiguous && !a.missingExpected;
				let o = lu(n, a, r);
				return l(o.text, ["damaged", "empty"].includes(o.status)), o.status === "available" || o.status === "recoverable";
			} catch (e) {
				return l("No se pudo comprobar la grabación: " + String(e instanceof Error ? e.message : e), !0), !1;
			} finally {
				s = !1;
			}
		}
		return a("vc1925-refresh").addEventListener("click", () => {
			u();
		}), a("vc1925-verify").addEventListener("click", () => {
			d();
		}), a("vc1925-persist").addEventListener("click", async () => {
			try {
				if (typeof e.navigator?.storage?.persist != "function") {
					l("El navegador no permite solicitar almacenamiento persistente; exporta las grabaciones.", !0);
					return;
				}
				let t = await e.navigator.storage.persist();
				l(t ? "Protección de almacenamiento concedida. Mantén igualmente copias exportadas." : "El navegador no concedió persistencia. Mantén copias exportadas.", !t), await u();
			} catch (e) {
				l("No se pudo solicitar protección: " + String(e instanceof Error ? e.message : e), !0);
			}
		}), typeof e.MutationObserver == "function" && new e.MutationObserver(() => {
			r.dataset.vc183Screen === "biblioteca" && u();
		}).observe(r, {
			attributes: !0,
			attributeFilter: ["data-vc183-screen"]
		}), e.VC_LIBRARY_HEALTH_1925 = {
			version: tu,
			refresh: u,
			verify: d,
			diagnostics: () => ({
				version: tu,
				records: o.length,
				storage: c,
				readOnly: !0,
				recorderReplaced: !1
			})
		}, r.dataset.vc183Screen === "biblioteca" && u(), !0;
	}
	function i() {
		r() || ++n < 60 && e.setTimeout?.(i, 250);
	}
	return t.readyState === "loading" ? t.addEventListener("DOMContentLoaded", i, { once: !0 }) : i(), !0;
}
// src/state/confirmed-storage-check-runtime.ts
var $ = Object.freeze({
	status: "unavailable",
	records: null,
	pendingIds: null
}), pu = 12e6, mu = (e, t = null, n = null) => Object.freeze({
	status: e,
	records: t,
	pendingIds: n
}), hu = (e, t, n) => {
	let r = [t.status, n.status], i = e !== "confirmed" || r.some((e) => [
		"different",
		"incomplete",
		"error",
		"stale"
	].includes(e)) ? "blocked" : r.every((e) => e === "verified") ? "verified" : "attention";
	return Object.freeze({
		version: "20.7.20",
		readOnly: !0,
		authoritative: !1,
		cloud: "not-checked",
		overall: i,
		primary: e,
		players: t,
		training: n
	});
}, gu = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : null, _u = (e, t) => !!e && e.VERSION === t && e.manualOnly === !0 && e.authoritative === !1 && typeof e.inspect == "function";
async function vu(e) {
	let t = null;
	try {
		if (t = e.localStorage.getItem(Wc), !t) return hu("missing", $, $);
		let n = Kc(e, {
			missing: "Guardado principal no disponible",
			compact: "Descompresión principal no disponible"
		});
		if (typeof n != "string" || !n || n.length > pu) return hu("invalid", $, $);
		let r = JSON.parse(n);
		if (!r || typeof r != "object" || Array.isArray(r)) return hu("invalid", $, $);
		if (e.localStorage.getItem("volleyCoachStateV43") !== t) return hu("changed", $, $);
	} catch {
		return hu("invalid", $, $);
	}
	let n = () => {
		try {
			return e.localStorage.getItem(Wc) === t;
		} catch {
			return !1;
		}
	}, r = async (e, t) => {
		if (!_u(e, t)) return $;
		try {
			let t = await e.inspect();
			if (!n()) return mu("stale");
			if (!t || typeof t != "object") return mu("error");
			let r = t;
			if (r.readOnly !== !0 || r.authoritative !== !1) return mu("error");
			let i = r.status;
			if (i !== "verified" && i !== "missing" && i !== "different" && i !== "incomplete") return mu("error");
			let a = gu(r.records), o = gu(r.pendingIds);
			return i === "verified" && (a === null || o !== 0) ? mu("error") : mu(i, a, o);
		} catch {
			return n() ? mu("error") : mu("stale");
		}
	}, i = await r(e.VC_PLAYER_SHADOW_20567, "20.5.67");
	if (!n()) return hu("changed", mu("stale"), $);
	let a = await r(e.VC_TRAINING_SHADOW_20572, "20.5.72");
	return n() ? hu("confirmed", i, a) : hu("changed", i, mu("stale"));
}
var yu = /* @__PURE__ */ new WeakMap(), bu = /* @__PURE__ */ new WeakSet();
function xu(e) {
	let t = e.document.getElementById("vc20720-check-storage"), n = e.document.getElementById("vc20720-storage-status");
	if (!t || !n) return null;
	let r = yu.get(e);
	if (r || (r = Object.freeze({
		VERSION: "20.7.20",
		readOnly: !0,
		manualOnly: !0,
		inspect: () => vu(e)
	}), yu.set(e, r), e.VC_CONFIRMED_STORAGE_20720 = r), bu.has(t)) return r;
	bu.add(t);
	let i = !1;
	return t.addEventListener("click", () => {
		i || (i = !0, t.disabled = !0, n.textContent = "Comparando el guardado confirmado con las copias de jugadores y entrenamientos…", r.inspect().then((e) => {
			let t = (e) => e.status === "verified" ? `Verificada (${e.records ?? "—"})` : e.status === "missing" ? "Sin copia" : e.status === "unavailable" ? "No disponible" : e.status === "stale" ? "El club cambió" : e.status === "incomplete" ? "IDs incompletos" : e.status === "different" ? "Diferente" : "Error de lectura";
			n.textContent = e.primary === "confirmed" ? `Jugadores: ${t(e.players)} · Entrenamientos: ${t(e.training)} · Nube: no verificada. Sin restauraciones automáticas.` : "No se ha podido confirmar un guardado estable. No se ha modificado ningún dato.", n.dataset.state = e.overall;
		}).catch(() => {
			n.textContent = "La comprobación no ha finalizado. Ningún dato se ha restaurado.", n.dataset.state = "blocked";
		}).finally(() => {
			i = !1, t.disabled = !1;
		}));
	}), r;
}
// src/domain/journal-recovery-inspector.ts
var Su = 27262976, Cu = (e, t) => Object.freeze({
	version: "20.5.19",
	source: "existing-v2011-pending-checkpoint",
	status: e,
	pendingCount: t,
	requiresManualReview: !0,
	autoResumeAllowed: !1
});
async function wu(n) {
	if (!n || !n.journal || typeof n.journal.inspect != "function" || typeof n.journal.newest != "function" || !n.accountId || !n.teamId || n.matchId === null || n.matchId === void 0 || !String(n.matchId)) return Cu("unavailable", null);
	let r = String(n.accountId).trim(), i = String(n.teamId);
	if (!r) return Cu("unavailable", null);
	let a = null;
	try {
		let o = e(await n.journal.inspect(r)), s = o?.pendingCount;
		if (typeof s != "number" || !Number.isSafeInteger(s) || s < 0) return Cu("unavailable", null);
		if (a = s, s === 0) return Cu("no-checkpoint", 0);
		if (s !== 1 || o?.hasOtherAccounts === !0 || o?.lastError) return Cu("ambiguous", s);
		let c = e(await n.journal.newest(r));
		if (!c || c.accountId !== r || c.status !== "pending" || c.mode !== "draft" && c.mode !== "upload" || typeof c.stateJson != "string" || c.stateJson.length === 0 || c.stateJson.length > Su) return Cu("unavailable", s);
		let l = e(e(e(JSON.parse(c.stateJson))?.equiposData)?.[i]);
		if (!l || !Array.isArray(l.scoutingMatches)) return Cu("missing-match", s);
		let u = t(l.scoutingMatches).map(e).filter((e) => e && String(e.id) === String(n.matchId));
		if (u.length !== 1) return Cu(u.length ? "ambiguous" : "missing-match", s);
		let d = co(ao(n.before), ao(n.after), ao(u[0]));
		return Cu(d === "durable-before" ? "checkpoint-before" : d === "durable-after" ? "checkpoint-after" : d === "unchanged-observed" ? "checkpoint-unchanged" : d === "divergent" ? "checkpoint-divergent" : "unavailable", s);
	} catch {
		return Cu("unavailable", a);
	}
}
// src/vc2055-entry.ts
typeof window < "u" && window.document && Wi(window, {
	installBridges: () => {
		Vl(window), Un(window), Zn(window), er(window), or(window), mr(window), Cr(window), Er(window), jr(window), Fr(window), Hr(window), Gr(window), Jr(window), Zr(window), ai(window), di(window), _i(window), bi(window), Ei(window), ji(window), Ne(window), Vi(window), Xi(window), ia(window), fa(window), ha(window), wa(window), Da(window), Aa(window), Na(window), La(window), Ba(window), Ua(window), _o(window), wo(window), Oo(window), Io(window), zo(window), Wo(window), Yo(window), $l(window), ze(window), un(window), vn(window), Cn(window), mt(window), wt(window), en(window), on(window), fu(window);
	},
	mountUi: () => {
		ve(window), at(window), ht(window), k(window), F(window), de(window), fe(window), Ve(window), nt(window), Hl(window), eu(window), bs(window), js(window), Js(window), sc(window), Xc(window), Fl(window), xu(window), Zi(window);
	}
}).start();
export { cs as CLUB_PILOT_DB, Gc as CONFIRMED_CLUB_PACKED_PREFIX, Wc as CONFIRMED_CLUB_STORAGE_KEY, tu as LIBRARY_HEALTH_VERSION, Zo as MAX_CLUB_PARTITION_CHARS, ts as MAX_ENTITY_ROWS, Ft as MAX_INDEXED_CONTACTS, Ao as MAX_LOCAL_MATCH_CHARS, jo as MAX_PACKED_STATE_CHARS, In as MAX_SEQUENCE_CHARACTERS, Ln as MAX_SEQUENCE_CONTACTS, ko as MAX_STORED_STATE_CHARS, Vc as PLAYER_COLD_REOPEN_KEY, Mc as PLAYER_REOPEN_TICKET_KEY, cc as PLAYER_SHADOW_DB, Ec as PLAYER_SHADOW_LOCK, yn as RALLY_SEARCH_PRESETS_KEY, ho as RALLY_WRITER_VERSION, ot as SEARCH_FILTERS, wl as TRAINING_COLD_REOPEN_KEY, Qc as TRAINING_FIELDS, Zc as TRAINING_SHADOW_DB, jl as TRAINING_SHADOW_LOCK, Nn as applyScoutingDraftRating, Mn as applyScoutingDraftSkill, bo as assembleClosedRally, xo as assembleRestoredLiveRally, l as attackEfficiency, ue as auditCommittedMatch, cu as auditLibraryIndices, o as auditMatchScores, Nr as buildScoutCodeV830, Dr as buildScoutingActionBase, Xt as calculateAnalysisPoints, C as canonicalReaders, ci as captureHistoricalRestoreTicket, No as captureLocalMatchSnapshot, $r as captureRallyEditorScope, ao as captureRecoveryFrame, ke as captureSharedMatchFrame, hn as catalogRallySearch, ni as changeRallyEditorDraft, oo as changedRecoveryAreas, lu as classifyLibraryRecording, Eo as classifyLocalSaveReceipt, N as classifyPreflight, co as classifyRecoveryEvidence, Yn as classifyScoutingPreflight, le as classifyStoredAction, zl as classifyTrainingPlan, Qa as compareConfirmedPoint, Xl as compareDeviceValidation, y as compareNativeCode, vi as createLiveRallyController, _e as createObservableMatchStore, to as createRallyShadowSession, mo as createRallyTransactionPilot, Be as createReadOnlyRenderGate, it as createScoutingProjectionStore, P as createShadowSession, Pn as cycleScoutingDraftRating, Tc as deletePlayerShadow, hl as deleteTrainingShadow, Lc as digestOriginalClub, Yr as dispatchNativeDirectAction, so as equalRecoveryFrames, nn as escapeAnalysisCSVCell, Yt as evaluateAnalysisContacts, hi as executeNativeRallyCommand, rn as exportAnalysisCSV, Jt as filterAnalysis, w as findCanonicalMatchSource, Br as finishScoutingCode, iu as formatLibraryBytes, Il as formatTrainingLocalDate, Zt as inspectAnalysisCoverage, Ht as inspectAnalysisIndexDiagnostics, V as inspectClosedRally, Is as inspectClubEntityRecovery, v as inspectCodeShape, vu as inspectConfirmedStorage, wu as inspectJournalRecovery, uu as inspectLibraryChunks, su as inspectLibraryQuota, De as inspectLiveSetStatistics, O as inspectMatchDomain, rr as inspectNativePreparation, tt as inspectPlayerBoxscore, wc as inspectPlayerShadow, R as inspectRallyRestoration, Qn as inspectRegistrationConditions, qi as inspectRuntimeHealth, Vn as inspectScoutingSequence, S as inspectSubstitution, ml as inspectTrainingShadow, on as installAnalysisExportBridge, wt as installAnalysisNormalizeBridge, en as installAnalysisOperationsBridge, mt as installAnalysisQueryBridge, un as installAnalysisViewBridge, Wi as installBootstrapCoordinator, Wo as installClubLocalStoreBridge, Yo as installClubSnapshotBridge, di as installHistoricalRestoreLane, bi as installLiveRallyController, _o as installLiveRallyWriterBridge, Io as installLocalReadbackBridge, Oo as installLocalSaveReceiptBridge, Ua as installMatchFinalizationBridge, La as installMatchManualResultBridge, Na as installMatchVideoOverlayBridge, $l as installMultiDeviceAPI, ji as installNativeRallyPlan, Ei as installNativeScoreRules, _i as installRallyCommandLane, ai as installRallyEditorLane, wo as installRallyRecordBridge, Cn as installRallySearchControls, vn as installRallySearchViewBridge, Ba as installRallyVideoBoundsBridge, er as installRegistrationGuardBridge, ze as installRenderMetricsBridge, Xi as installRuntimeHealthBridge, jr as installScoutActionBuilderBridge, ia as installScoutActionMetadataBridge, fa as installScoutActionNormalizerBridge, wa as installScoutAdvancedFieldsBridge, Hr as installScoutCodeBuilderBridge, Fr as installScoutCodeFormatBridge, Zr as installScoutDirectActionLane, Da as installScoutIdentityFieldsBridge, zo as installScoutIndexedJournalBridge, Aa as installScoutMatchVideoContainerBridge, Er as installScoutPlayerResolverBridge, Gr as installScoutRegistrationBridge, Jr as installScoutRegistrationLane, ha as installScoutTacticalFieldsBridge, Un as installScoutingDraftBridge, Cr as installScoutingExtensionsBridge, mr as installScoutingLexerBridge, Zn as installScoutingPreflightBridge, or as installScoutingPreparationBridge, Ne as installSharedMatchContext, Vi as installSharedRallyTimeline, Vl as installTrainingPlanningBridge, Vt as invalidateAnalysisIndex, li as isHistoricalRestoreTicketCurrent, ei as isRallyEditorScopeCurrent, Ae as isSharedMatchFrameCurrent, Ii as lastClosedRallyRef, fr as lexScoutingCode, Li as listClosedRallies, Fi as listClosedRallyRefs, ht as mountAnalysisQueryPerformance, js as mountClubEntityPanel, bs as mountClubPilotPanel, Js as mountClubRecoveryPanel, sc as mountClubRehydrationPanel, de as mountCommittedPanel, xu as mountConfirmedStoragePanel, k as mountDomainDiagnostic, fe as mountGrammarPanel, Ve as mountLiveStatisticsPanel, eu as mountMultiDevicePanel, ve as mountObservablePanel, nt as mountPlayerBoxscore, Xc as mountPlayerShadowPanel, Hl as mountRallyShadowPanel, Zi as mountRuntimeHealthPanel, at as mountScoutingProjectionStore, F as mountShadowPanel, Fl as mountTrainingShadowPanel, fu as mountVideoLibraryHealth, Ci as nativeCountWonSets, Di as nativeNextRotationNo, wi as nativeRotateValues, Si as nativeSetHasWinner, xi as nativeSetTarget, s as nextRotation, na as normalizeActionVideoTimestamp, Sa as normalizeAdvancedScoutingFields, St as normalizeAnalysisMatch, bt as normalizeAnalysisZone, Mr as normalizeContactMetadata, Va as normalizeMatchFinalizationFields, Fa as normalizeMatchManualResult, ja as normalizeMatchVideoOverlay, ut as normalizeRallySearchFilters, Ra as normalizeRallyVideoBounds, ua as normalizeScoutingActionBase, Ta as normalizeScoutingIdentityFields, Oa as normalizeScoutingMatchVideoContainer, pa as normalizeTacticalActionFields, kr as opponentScoutingPlayerFields, Or as ownScoutingPlayerFields, Yl as parseDeviceValidation, Rc as parsePlayerReopenTicket, An as parseScoutingDraftHead, Ol as parseTrainingColdTicket, Ds as pilotClubEntityDelta, hs as pilotClubPartitions, re as planAwardPoint, os as planClubEntities, X as planClubPartitions, Oi as planNativePoint, ki as planNativeUndo, gc as planPlayerShadow, sl as planTrainingShadow, B as planUndoLastRally, Ur as prepareContactRegistration, ir as prepareNativeScoutingAction, Hc as preparePlayerColdReopen, zc as preparePlayerReopenTicket, jc as preparePlayerShadowBackup, ri as prepareRallyCorrection, zr as prepareScoutingCodeInput, kl as prepareTrainingColdReopen, Cl as prepareTrainingShadowBackup, Us as previewHistoricIds, ea as projectDataVolleyFields, ge as projectObservableMatch, c as projectPoint, Ri as projectRallyReviewRows, zi as projectRecentRallies, L as projectSetBoundary, dt as queryRallies, ta as readActionVideoTime, D as readCanonicalLiveActions, T as readCanonicalMatch, E as readCanonicalSet, Kc as readConfirmedClubState, xn as readRallySearchPresets, Pe as readSharedMatch, Fn as recentScoutingDraftCodes, Qt as reconcileAnalysisPoints, nc as reconstructClubEntityFields, Ac as reconstructPlayersForBackup, xl as reconstructTrainingsForBackup, au as recordingKind, ou as recordingLabel, Kr as registerNativeScoutingAction, rc as rehearseClubEntityRecovery, Ws as rehearseHistoricIds, gs as removeClubPilot, cn as renderDataEngineView, gn as renderRallySearchView, Jl as reportDeviceValidation, wr as resolveOwnScoutingPlayer, ss as sameClubEntityData, es as sameClubPartitionPlan, So as sameRallyRecord, xr as scanAdvancedExtension, br as scanConeExtension, yr as scanSubzoneExtension, je as selectSharedAnalysisMatch, qo as serializeClubIndependentLibrary, Ko as serializeClubSnapshot, u as sideOutBreakPoint, Ll as startOfTrainingWeek, ti as syncRallyEditorDraftCodes, Rl as totalTrainingMinutes, Q as tryAcquirePlayerShadowLock, Uc as verifyPlayerColdReopen, Bc as verifyPlayerReopenTicket, a as verifyRallyScore, Po as verifyStoredLocalMatch, Al as verifyTrainingColdReopen, Ho as writeClubLocalState, Cc as writePlayerShadow, Lo as writeScoutJournalTransaction, pl as writeTrainingShadow };
