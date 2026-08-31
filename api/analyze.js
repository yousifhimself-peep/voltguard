export async function analyzeRequest(req, res) {
    if (req.method !== 'POST') {
        res.statusCode = 405;
        res.end('Method not allowed');
        return;
    }
    let body = '';
    req.on('data', (chunk) => body += chunk);
    req.on('end', async () => {
        try {
            const payload = JSON.parse(body || '{}');
            const key = process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY;
            if (!key) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ mode: 'local', summary: buildLocalSummary(payload) }));
                return;
            }
            const isAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);
            const prompt = `Act as a Senior Electrical PE. Audit this industrial circuit schedule for inrush, thermal derating, harmonics, and IEC 60364 / NEC / SASO compliance. Return concise Markdown with headings: Executive readout, Priority findings, Verification checklist. Data: ${JSON.stringify(payload)}`;
            const url = isAnthropic ? 'https://api.anthropic.com/v1/messages' : 'https://api.openai.com/v1/chat/completions';
            const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
            if (isAnthropic) {
                headers['x-api-key'] = key;
                headers['anthropic-version'] = '2023-06-01';
                delete headers.Authorization;
            }
            const init = isAnthropic ? { model: 'claude-3-5-sonnet-latest', max_tokens: 900, messages: [{ role: 'user', content: prompt }] } : { model: 'gpt-4o-mini', max_tokens: 900, messages: [{ role: 'user', content: prompt }] };
            const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(init) });
            const json = await response.json();
            const summary = isAnthropic ? json.content?.[0]?.text : json.choices?.[0]?.message?.content;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ mode: 'ai', summary: summary || buildLocalSummary(payload) }));
        }
        catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Unable to analyze request' }));
        }
    });
}
function buildLocalSummary(payload) { const results = payload.results || []; const highDrop = results.filter((r) => r.voltageDrop > 3); const motors = (payload.loads || []).filter((l) => l.type === 'motor'); return `## Executive readout\n\n${results.length} circuits reviewed against the configured 400 V three-phase system. ${highDrop.length ? `**${highDrop.length} branch voltage-drop exception(s)** require attention.` : '**No branch voltage-drop exceptions** detected in this first-pass screen.'}\n\n## Priority findings\n\n- **Motor inrush:** ${motors.length ? `${motors.length} inductive motor load(s) detected. Confirm starting method, locked-rotor current and instantaneous-trip coordination.` : 'No motor loads detected in the current schedule.'}\n- **Thermal derating:** Validate ambient temperature, grouping, enclosure ventilation and installation method against the selected cable table.\n- **Harmonics:** For LED drivers, VFDs and other non-linear loads, verify neutral loading, K-factor/THD and upstream transformer capacity.\n\n## Verification checklist\n\n- Confirm protective-device breaking capacity and selectivity under the available fault current.\n- Verify PE/PEN sizing, earthing continuity and RCD requirements per the adopted IEC 60364 / NEC / SASO basis.\n- Field-test torque, insulation resistance and phase rotation before energization.`; }
