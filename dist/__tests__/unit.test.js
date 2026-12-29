import test from 'node:test';
import assert from 'node:assert/strict';
import { toCentimes, fromCentimes, formatMad, assertNonNegativeCentimes } from '../utils/money.js';
import { encryptString, decryptString, sha256 } from '../utils/crypto.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { scoreCvAgainstOffer } from '../services/ai.service.js';
import { cvSchema } from '../validators/user.schemas.js';
import { heuristicExtract } from '../services/cv.service.js';
process.env.TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
test('money: decimal precision MAD -> centimes', () => {
    assert.equal(toCentimes(10), 1000);
    assert.equal(toCentimes('0.30'), 30);
    assert.equal(toCentimes('0.15'), 15);
    assert.equal(toCentimes('0.1') + toCentimes('0.2'), 30);
    assert.equal(fromCentimes(30), 0.3);
    assert.equal(formatMad(1000), '10.00');
    assert.equal(formatMad(30), '0.30');
    assert.throws(() => assertNonNegativeCentimes(-1));
    assert.throws(() => assertNonNegativeCentimes(1.5));
});
test('crypto: encrypt/decrypt roundtrip with random IV', () => {
    const plain = 'ya29.sensitive_refresh_token';
    const a = encryptString(plain);
    const b = encryptString(plain);
    assert.notEqual(a, b);
    assert.equal(decryptString(a), plain);
    assert.equal(decryptString(b), plain);
    assert.notEqual(sha256('a'), sha256('b'));
});
test('escapeRegex prevents regex injection', () => {
    const escaped = escapeRegex('REF-(2026)+[test]');
    assert.ok(new RegExp(escaped, 'i').test('ref-(2026)+[test]'));
    assert.ok(!new RegExp(escaped, 'i').test('REFX2026test'));
});
test('AI matching: score uses only CV facts', () => {
    const cv = {
        fullName: 'Ahmed Benali',
        professionalTitle: 'Ingénieur informatique',
        skills: ['Java', 'Spring Boot', 'SQL'],
        location: 'Rabat',
        experience: [{ title: 'Développeur Java', company: 'OCP' }],
        education: [{ degree: 'Bac+5 Informatique', school: 'ENSIAS' }],
    };
    const high = scoreCvAgainstOffer(cv, {
        title: 'Ingénieur Java Spring Boot',
        location: 'Rabat',
        description: 'Développement Java Spring Boot SQL au sein de notre équipe',
        requirements: 'Bac+5 Informatique, expérience développeur Java',
    });
    const low = scoreCvAgainstOffer(cv, {
        title: 'Chirurgien cardiologue',
        location: 'Oujda',
        description: 'Chirurgie cardiaque, médecine, bloc opératoire',
    });
    assert.ok(high.score > low.score, `expected ${high.score} > ${low.score}`);
    assert.ok(high.reasons.length > 0);
    assert.ok(high.score <= 99);
});
test('CV schema migrates legacy string languages/certifications without loss', () => {
    const legacy = cvSchema.parse({
        fullName: 'Sara Benali',
        skills: 'React, TypeScript',
        languages: ['Français - Langue maternelle', 'Anglais - B2'],
        certifications: ['AWS Cloud Practitioner'],
        otherInformation: 'Disponible immédiatement',
    });
    assert.deepEqual(legacy.skills, ['React', 'TypeScript']);
    assert.deepEqual(legacy.languages, [
        { language: 'Français', level: 'Langue maternelle' },
        { language: 'Anglais', level: 'B2' },
    ]);
    assert.deepEqual(legacy.certifications, [{ title: 'AWS Cloud Practitioner', issuer: '', date: '' }]);
    assert.equal(legacy.otherInformation, 'Disponible immédiatement');
    const structured = cvSchema.parse({
        fullName: 'Sara Benali',
        linkedIn: 'https://linkedin.com/in/sara',
        portfolio: 'https://sara.dev',
        personalSkills: ['Communication'],
        languages: [{ language: 'Arabe', level: 'C1 – Avancé' }],
        certifications: [{ title: 'Scrum Master', issuer: 'PSI', date: '2024' }],
        projects: [{ name: 'Portail', description: 'React', link: 'https://sara.dev/portail' }],
        interests: 'Lecture',
    });
    assert.equal(structured.linkedIn, 'https://linkedin.com/in/sara');
    assert.deepEqual(structured.projects, [{ name: 'Portail', description: 'React', link: 'https://sara.dev/portail' }]);
    assert.equal(structured.languages[0]?.level, 'C1 – Avancé');
});
test('PDF heuristic extraction never invents fields', () => {
    const out = heuristicExtract('Contact: sara@example.com | +212 612345678 | linkedin.com/in/sara');
    assert.equal(out.email, 'sara@example.com');
    assert.ok(out.phone.includes('612345678'));
    assert.equal(out.fullName, '');
    assert.equal(out.professionalTitle, '');
    assert.equal(out.experience.length, 0);
});
