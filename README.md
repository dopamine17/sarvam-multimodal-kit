# Sarvam Multimodal Kit

A small Node.js toolkit for building multilingual prototypes during the Sarvam Year-End Hackathon. It accepts code-mixed speech, text or a single image and prints JSON.

| Command | What happens |
| --- | --- |
| voice | Saaras v4 transcribes speech in codemix mode. Sarvam 105B translates the transcript into English. |
| english | Sarvam 105B translates text into English with instructions to preserve names and numbers. |
| caption | Qwen38-27B through Sarvam's chat endpoint generates a short image description. |

## Run locally

Use Node.js 22.17+ or 24+. There are no dependencies to install. Set SARVAM_API_KEY in your shell or secret manager. Keep it out of source control and client-side code.

```sh
node cli.mjs english "કાલે સવારે નવ વાગ્યે મળીએ."
node cli.mjs english "कल स्टेशन पर मिलते हैं।"
node cli.mjs voice clip.wav
node cli.mjs caption sign.jpg
```

Voice accepts WAV, MP3, M4A or OGG files up to 8 MiB. Images can be JPEG, WebP or PNG up to 1.5 MB. Text input is limited to 1,500 characters. The voice command makes two API calls. Each other command makes one.

These commands send the supplied input to Sarvam and may consume credits. Use files you have permission to share. Check the original before relying on generated translations or captions.

## Offline tests

Run `node --test` to check multipart uploads, model routing, validation and throttling with mocked responses. No key required.
