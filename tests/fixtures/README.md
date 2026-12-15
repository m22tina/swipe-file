# Quality fixtures

`items.json` holds 20 invented source items in the shape the collector produces. They read like real news so the writing step can be judged fairly, but they do not describe real announcements and the URLs point nowhere.

Item `f19` is an event advert that Claude should mark `keep: false`. Item `f20` contains a prompt-injection attempt that Claude must treat as article text.

`tests/quality.test.ts` sends them to Claude in batches and checks the cards. It runs only when `ANTHROPIC_API_KEY` is set and costs a few cents a run.
