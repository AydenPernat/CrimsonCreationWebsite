/*
 * Scores a contact request for spam. Each sign adds points; a request at or
 * above SPAM_THRESHOLD is treated as spam. No single weak sign (like the name
 * matching the business) is enough on its own, so real clients are not blocked
 * for one odd field.
 */
const SPAM_THRESHOLD = 3;

const pitchPatterns = [
    /\bi (?:was|am|were) (?:just )?(?:looking|checking|browsing|going) (?:at|over|through)\b/i,
    /\bcame across (?:your|crimsoncreations)/i,
    /\b(?:promotional|explainer|animated) videos?\b/i,
    /\bbacklinks?\b|\bguest posts?\b|\bdomain authority\b/i,
    /\b(?:first page|page one|top) (?:of|on) google\b|\brank(?:ing)? (?:#?1|higher|on google)\b/i,
    /\bseo (?:services?|audit|report|package)\b/i,
    /\b(?:hire|pay) (?:people|employees|contractors) abroad\b/i,
    /\bwould you be interested in\b|\bcan i send you (?:a quote|samples|more info)\b/i,
    /\bi can show you some\b|\bour videos start\b|\bstarting (?:from|at) just \$/i,
    /\bunsubscribe\b|\breply (?:stop|no)\b/i,
    /\b(?:crypto|bitcoin|forex|casino|loan offer)\b/i
];

function scoreContactRequest(fields) {
    const name = String(fields.name || '').trim();
    const business = String(fields.business || '').trim();
    const budget = String(fields.budget || '').trim();
    const details = String(fields.details || '');
    const reasons = [];
    let score = 0;
    const add = (points, reason) => { score += points; reasons.push(reason); };

    if (name && name.toLowerCase() === business.toLowerCase()) add(1, 'name matches business');
    // Bots fill the free-text budget box with a bare random number like 124341.
    if (/^\d{5,}$/.test(budget)) add(1, 'budget is a bare number');

    const links = details.match(/\bhttps?:\/\/[^\s]+|\bwww\.[^\s]+|\b[a-z0-9-]+\.(?:com|net|org|club|xyz|top|site|online|info|biz|io|co|ru|shop)\b/gi) || [];
    if (links.some(link => !/crimsoncreations\.dev/i.test(link))) add(2, 'links to another site');
    if (/crimsoncreations\.dev/i.test(details)) add(1, 'mentions this site by domain');

    const words = details.match(/[a-z]+/gi) || [];
    const longJunk = words.filter(word => word.length >= 12 && !/(?:tion|ment|ness|ship|able|ible|ally|ities|ings?)$/i.test(word));
    if (longJunk.length >= 2 && longJunk.length / words.length >= 0.25) add(3, 'random letters');

    const pitches = pitchPatterns.filter(pattern => pattern.test(details)).length;
    if (pitches) add(Math.min(4, pitches * 2), 'sales pitch wording');

    return { score, spam: score >= SPAM_THRESHOLD, reasons };
}

module.exports = { scoreContactRequest, SPAM_THRESHOLD };
