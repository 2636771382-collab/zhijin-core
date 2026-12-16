export function isAssisted(aid) {
    return aid === 'formula_sheet' || aid === 'hint' || aid === 'explanation_seen' || aid === 'mixed';
}
export function summarizeArchiveAttempts(rows) {
    const sums = {
        correct: 0,
        incorrect: 0,
        skipped: 0,
        unknown: 0,
        excluded: 0,
        assisted: 0,
        answeredGraded: 0,
        closedBookCorrect: 0
    };
    for (const row of rows){
        if (row.response_origin === 'forced_guess' || row.evaluation_validity === 'excluded') {
            sums.excluded++;
            continue;
        }
        if (isAssisted(row.aid_status)) sums.assisted++;
        const outcome = row.outcome;
        if (outcome === 'correct' || outcome === 'incorrect') {
            sums[outcome]++;
            sums.answeredGraded++;
            if (outcome === 'correct' && row.response_origin === 'genuine' && row.evaluation_validity === 'valid' && row.aid_status === 'closed_book') sums.closedBookCorrect++;
        } else if (outcome === 'skipped') sums.skipped++;
        else sums.unknown++;
    }
    return sums;
}
export function attemptTiming(a) {
    const mode = a.timingMode || 'unknown';
    const ms = mode === 'off' || !(a.elapsedMs > 0) ? null : a.elapsedMs;
    return {
        timingMode: mode,
        elapsedMs: a.timingPartial ? null : ms,
        partialMs: a.timingPartial ? ms : null,
        timingPartial: !!a.timingPartial
    };
}
