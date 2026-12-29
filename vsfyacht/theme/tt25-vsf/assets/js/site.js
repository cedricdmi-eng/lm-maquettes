/* VSF Yacht : animations. Sans dépendance. Le contenu reste lisible sans ce fichier. */
(() => {
	const $ = (s, c = document) => c.querySelector(s);
	const $$ = (s, c = document) => [...c.querySelectorAll(s)];
	const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const racine = document.documentElement;
	const auDefilement = [];

	/* En-tête : opaque après le haut de page, masqué en descendant, rappelé en remontant */
	let dernier = scrollY;
	auDefilement.push(() => {
		const y = scrollY;
		racine.classList.toggle('defile', y > 40);
		if (Math.abs(y - dernier) > 6) {
			racine.classList.toggle('cache-entete', y > dernier && y > 500);
			dernier = y;
		}
	});

	/* Titres révélés ligne par ligne */
	$$('.vsf-hero h1, .vsf-sec--titre h1').forEach((t) => {
		t.classList.add('titre-anime');
		const lignes = t.innerHTML.split(/<br\s*\/?>/i);
		t.innerHTML = lignes.map((l) => `<span class="ligne"><span>${l}</span></span>`).join(' ');
	});

	/* Apparitions */
	$$('.vsf-sec h2, .vsf-sec h3, .vsf-sec p, .vsf-sec .wp-block-buttons, .vsf-liste li, .vsf-tarifs tr, .vsf-ecole .wp-block-cover__inner-container > *, .vsf-flotte__tete > *, .vsf-volet__texte > *, .vsf-conditions details')
		.filter((e) => !e.closest('.vsf-manifeste, form, details > *') && !e.matches('.vsf-manifeste'))
		.forEach((e) => {
			const i = [...e.parentNode.children].indexOf(e);
			e.style.setProperty('--d', Math.min(i, 6) * 0.07 + 's');
			e.classList.add('rv');
		});
	const oeil = new IntersectionObserver((l) => l.forEach((e) => {
		if (e.isIntersecting) { e.target.classList.add('vu'); oeil.unobserve(e.target); }
	}), { rootMargin: '0px 0px -8% 0px' });
	$$('.rv, .vsf-image, .titre-anime, .vsf-hero').forEach((e) => oeil.observe(e));

	/* Manifeste : les mots s'allument au fil de la lecture */
	$$('.vsf-manifeste').forEach((p) => {
		if (calme) return;
		p.innerHTML = p.textContent.split(/ +/).map((m) => `<span class="mot">${m.replace(/</g, '&lt;')}</span>`).join(' ');
		const mots = $$('.mot', p);
		auDefilement.push(() => {
			const r = p.getBoundingClientRect();
			const av = borne((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
			mots.forEach((m, i) => m.classList.toggle('vu', i < av * mots.length));
		});
	});

	/* Chiffres : compte progressif */
	$$('.vsf-chiffre__n').forEach((e) => {
		const fin = parseInt(e.textContent.replace(/\D/g, ''), 10);
		if (calme || !fin || fin < 10) return;
		const texte = e.textContent;
		const debut = fin > 1900 && fin < 2100 ? fin - 40 : 0;
		const o = new IntersectionObserver(([x]) => {
			if (!x.isIntersecting) return;
			o.disconnect();
			const t0 = performance.now();
			const pas = (t) => {
				const k = borne((t - t0) / 1800);
				const v = Math.round(debut + (fin - debut) * (1 - Math.pow(1 - k, 4)));
				e.textContent = k < 1 ? (/\s/.test(texte) ? v.toLocaleString('fr-CA') : v) : texte;
				if (k < 1) requestAnimationFrame(pas);
			};
			requestAnimationFrame(pas);
		}, { threshold: 0.4 });
		o.observe(e);
	});

	/* Flotte : le défilement vertical fait avancer les voiliers */
	$$('.vsf-flotte').forEach((s) => {
		const cadre = $('.vsf-flotte__cadre', s);
		const piste = $('.vsf-flotte__piste', s);
		if (!cadre || !piste) return;
		const jauge = document.createElement('div');
		jauge.className = 'vsf-flotte__jauge';
		jauge.innerHTML = '<i></i>';
		jauge.setAttribute('aria-hidden', 'true');
		cadre.append(jauge);
		let course = 0;
		const large = matchMedia('(min-width: 1000px) and (min-height: 640px) and (pointer: fine)');
		const mesurer = () => {
			const ok = large.matches && !calme;
			s.classList.toggle('epingle', ok);
			piste.style.transform = '';
			course = ok ? Math.max(0, piste.scrollWidth - racine.clientWidth) : 0;
			s.style.height = ok ? innerHeight + course + 'px' : '';
		};
		const avancer = () => {
			const k = course
				? borne(-s.getBoundingClientRect().top / course)
				: piste.scrollLeft / Math.max(1, piste.scrollWidth - piste.clientWidth);
			if (course) piste.style.transform = `translate3d(${-k * course}px,0,0)`;
			jauge.firstChild.style.transform = `scaleX(${k})`;
		};
		mesurer();
		addEventListener('resize', () => { mesurer(); avancer(); });
		addEventListener('load', () => { mesurer(); avancer(); });
		piste.addEventListener('scroll', avancer, { passive: true });
		piste.addEventListener('focusin', (e) => {
			const b = e.target.closest('.vsf-bateau');
			if (!course || !b || !e.target.matches(':focus-visible')) return;
			cadre.scrollLeft = 0;
			scrollTo({ top: s.offsetTop + borne(b.offsetLeft - 60, 0, course), behavior: 'instant' });
		});
		auDefilement.push(avancer);
	});

	/* Route du périple, tracée d'une escale à l'autre */
	$$('.vsf-route').forEach((ul) => {
		const NS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(NS, 'svg');
		svg.setAttribute('aria-hidden', 'true');
		svg.innerHTML = '<path fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5" stroke-dasharray="3 8"/><path fill="none" stroke="#EB7A39" stroke-width="2"/><g><circle r="15" fill="#fff"/><path d="M-1-9V5H-8C-7-1-4-6-1-9ZM1-6C5-3 7 1 7 5H1ZM-9 7H9L6 10H-6Z" fill="#00517A"/></g>';
		const li = $$('li', ul);
		ul.append(svg);
		const [fond, trait] = $$('path', svg);
		const voilier = $('g', svg);
		let L = 0, pts = [];
		const tracer = () => {
			pts = li.map((x) => [x.offsetLeft + 7, x.offsetTop + x.offsetHeight / 2]);
			let d = `M${pts[0]}`;
			for (let i = 1; i < pts.length; i++) {
				const [a, b] = [pts[i - 1], pts[i]];
				const m = (b[1] - a[1]) * 0.55;
				d += `C${a[0]} ${a[1] + m} ${b[0]} ${b[1] - m} ${b}`;
			}
			fond.setAttribute('d', d);
			trait.setAttribute('d', d);
			L = trait.getTotalLength();
			trait.style.strokeDasharray = L;
		};
		const naviguer = () => {
			const r = ul.getBoundingClientRect();
			const k = calme ? 1 : borne((innerHeight * 0.62 - r.top) / r.height);
			trait.style.strokeDashoffset = L * (1 - k);
			const p = trait.getPointAtLength(L * k);
			voilier.setAttribute('transform', `translate(${p.x} ${p.y})`);
			li.forEach((x, i) => x.classList.toggle('atteint', p.y >= pts[i][1] - 4));
		};
		tracer();
		addEventListener('resize', () => { tracer(); naviguer(); });
		addEventListener('load', () => { tracer(); naviguer(); });
		auDefilement.push(naviguer);
	});

	/* Bannières : léger décalage de l'image au défilement */
	if (!calme) {
		$$('.wp-block-cover').forEach((c) => {
			const cibles = () => $$(':scope > img, :scope > canvas', c);
			const hero = c.classList.contains('vsf-hero');
			auDefilement.push(() => {
				const r = c.getBoundingClientRect();
				if (r.bottom < -50 || r.top > innerHeight + 50) return;
				const t = hero ? `translate3d(0,${-r.top * 0.25}px,0) scale(${1 + borne(-r.top / r.height) * 0.08})`
					: `translate3d(0,${(r.top / innerHeight) * -60}px,0) scale(1.14)`;
				cibles().forEach((x) => { x.style.transform = t; });
			});
		});
	}

	/* Boucle de défilement */
	let prevu = false;
	const jouer = () => { prevu = false; auDefilement.forEach((f) => f()); };
	const planifier = () => { if (!prevu) { prevu = true; requestAnimationFrame(jouer); } };
	addEventListener('scroll', planifier, { passive: true });
	addEventListener('resize', planifier);
	jouer();

	/* Page d'accueil : l'eau bouge vraiment. Horizon et coque sont exclus du mouvement. */
	const eau = () => {
		const hero = $('.vsf-hero:not(.vsf-hero--page)');
		const img = hero && $('img.wp-block-cover__image-background', hero);
		if (!img || calme || !/voilier-heure-bleue/.test(img.src)) return;
		const cv = document.createElement('canvas');
		const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
		if (!gl) return;
		const src = new Image();
		src.src = img.src;
		src.decode().then(() => {
			const S = (t, c) => { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); return s; };
			const pr = gl.createProgram();
			gl.attachShader(pr, S(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'));
			gl.attachShader(pr, S(gl.FRAGMENT_SHADER, `
				#ifdef GL_FRAGMENT_PRECISION_HIGH
				precision highp float;
				#else
				precision mediump float;
				#endif
				varying vec2 v;uniform sampler2D im;uniform float t;uniform vec4 cadre;uniform vec3 souris;
				void main(){
					vec2 u=cadre.xy+v*cadre.zw;
					float h=.522;
					float eau=smoothstep(h,h+.03,u.y);
					float coque=smoothstep(.69,.74,u.x)*(1.-smoothstep(.89,.93,u.x))*(1.-smoothstep(.6,.66,u.y));
					eau*=1.-coque;
					float z=1./(u.y-h+.035);
					float x=(u.x-.5)*z;
					float o=sin(z*2.1+t*1.15+sin(x*.9+t*.3)*1.4)+.6*sin(z*3.7-t*.9+x*1.7)+.4*sin(x*3.1+z*1.3+t*1.6);
					float q=u.y-h;
					vec2 dl=vec2(o*.0085,cos(z*2.6+t*1.3+x*.7)*.006)*(.25+q*3.2)*eau;
					vec2 m=(u-souris.xy)*vec2(1.,2.6);
					float r=length(m);
					float onde=sin(r*70.-t*5.)*exp(-r*11.)*souris.z*eau;
					dl+=onde*.008;
					vec3 c=texture2D(im,u+dl).rgb;
					c+=c*(o*.05*eau*(.4+q)+onde*.22);
					gl_FragColor=vec4(c,1.);
				}`));
			gl.linkProgram(pr);
			if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
			gl.useProgram(pr);
			gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
			const a = gl.getAttribLocation(pr, 'p');
			gl.enableVertexAttribArray(a);
			gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
			[[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
			const U = (n) => gl.getUniformLocation(pr, n);
			const ut = U('t'), uc = U('cadre'), us = U('souris');
			let cadre = [0, 0, 1, 1];
			const taille = () => {
				const w = hero.clientWidth, h = hero.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
				cv.width = w * dpr; cv.height = h * dpr;
				gl.viewport(0, 0, cv.width, cv.height);
				const ri = src.width / src.height, rc = w / h;
				const pos = getComputedStyle(img).objectPosition.split(' ').map((x) => parseFloat(x) / 100);
				const [fw, fh] = rc > ri ? [1, ri / rc] : [rc / ri, 1];
				cadre = [(1 - fw) * pos[0], (1 - fh) * pos[1], fw, fh];
			};
			taille();
			addEventListener('resize', taille);
			const s = [0.4, 0.8, 0];
			let force = 0;
			hero.addEventListener('pointermove', (e) => {
				const r = cv.getBoundingClientRect();
				s[0] = cadre[0] + ((e.clientX - r.left) / r.width) * cadre[2];
				s[1] = cadre[1] + ((e.clientY - r.top) / r.height) * cadre[3];
				force = 1;
			});
			img.after(cv);
			cv.setAttribute('aria-hidden', 'true');
			cv.style.transform = img.style.transform;
			let visible = true, id = 0;
			const image = (t) => {
				force *= 0.975;
				s[2] += (force - s[2]) * 0.08;
				gl.uniform1f(ut, (t / 1000) % 3600);
				gl.uniform4fv(uc, cadre);
				gl.uniform3fv(us, s);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
				id = visible && !document.hidden ? requestAnimationFrame(image) : 0;
			};
			const reprendre = () => { if (!id && visible && !document.hidden) id = requestAnimationFrame(image); };
			new IntersectionObserver(([e]) => { visible = e.isIntersecting; reprendre(); }).observe(hero);
			document.addEventListener('visibilitychange', reprendre);
			cv.addEventListener('webglcontextlost', () => cv.remove());
			reprendre();
			requestAnimationFrame(() => cv.classList.add('pret'));
		}).catch(() => {});
	};
	document.readyState === 'complete' ? eau() : addEventListener('load', eau);

	/* Formulaire : voilier choisi, plan d'eau et délai anti-robots */
	$$('.vsf-form').forEach((f) => {
		const q = new URLSearchParams(location.search);
		const noms = { 'la-gaspesienne': 'La Gaspésienne', desirade: 'Desirade', 'folies-a-deux': 'Folies à Deux', '7e-ciel': '7e ciel' };
		const b = q.get('bateau');
		if (noms[b]) f.demande.value = `Voilier souhaité : ${noms[b]}\n`;
		if (q.get('zone') === 'quebec' || b === 'desirade' || b === '7e-ciel') f.zone.selectedIndex = 1;
		if (q.get('zone') === 'autre') f.zone.selectedIndex = 3;
		const t0 = Date.now();
		/* Si l'envoi échoue, le texte saisi est remis en place. */
		const champs = ['nom', 'courriel', 'tel', 'zone', 'depart', 'retour_date', 'demande'];
		const etat = q.get('envoi');
		try {
			if (etat && etat !== 'ok') {
				const v = JSON.parse(sessionStorage.getItem('vsf-devis') || '{}');
				champs.forEach((c) => { if (v[c]) f.elements[c].value = v[c]; });
			} else if (etat) sessionStorage.removeItem('vsf-devis');
		} catch (e) { /* stockage indisponible */ }
		f.addEventListener('submit', () => {
			f.delai.value = Date.now() - t0;
			try { sessionStorage.setItem('vsf-devis', JSON.stringify(Object.fromEntries(champs.map((c) => [c, f.elements[c].value])))); } catch (e) { /* idem */ }
		});
	});
})();
