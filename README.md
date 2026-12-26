# Listen In · Sarvam Multimodal Kit

[Try ten languages](https://listen-in-sarvam-kit.dhairyalabs.workers.dev/) · [Watch the demo](https://listen-in-sarvam-kit.dhairyalabs.workers.dev/walkthrough.mp4)

What if someone in your family finds a printed notice easier to understand by ear? Pick a language and press Listen. Switch languages to compare the same library reminder, then use the audio controls to replay a tricky phrase.

The public example uses pre-generated Mayura translations and Bulbul speech in Gujarati, Hindi, Marathi, Bengali, Punjabi, Tamil, Telugu, Kannada, Malayalam and Odia. No API key or microphone required to listen. Machine translations can make mistakes. Check times and dates against the original.

## Make your own notice

Use Node.js 22.17+ with SARVAM_API_KEY set in your environment. From a fresh checkout run the following commands. Generation sends your message to Sarvam and makes 20 billable API calls. Use a non-sensitive example.

```sh
node generate.mjs "The library closes at three today. Please return your books before lunch."
python3 -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/ and select a language. The generator writes each WAV and a JSON manifest under audio/ and refuses to overwrite existing files. Move the audio folder aside before rerunning. Serve only the HTML and audio folder for public hosting. Keep your keys outside the web root.

To compare speech recognition with the translated text, run `node companion.mjs timings audio/gu.wav` (one additional Saaras call). Expect normalization such as spoken numbers becoming digits. For document input, dictation and voice agents see [the companion guide](COMPANION.md).

## Sarvam Multimodal Kit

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
