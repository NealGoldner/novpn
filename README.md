# Carl AI English Tutor 🎓

> **Your 24/7 Personal AI English Coach powered by Gemini 2.5 Live API.**

Carl is a real-time English tutor built on top of the Google Gemini 2.5 Flash Native Audio model. Unlike traditional text-based bots, Carl interacts via live voice calls, providing professional diagnostics on grammar, pronunciation, and vocabulary in real-time.

## 🚀 Key Features

- **Live Voice Calls**: Ultra-low latency Native Audio experience that feels like a real phone call.
- **Live Diagnosis**: Carl uses the `provide_feedback` function to capture errors, Chinglish, and pronunciation flaws as you speak.
- **Bilingual Bridge**: Optional live interpretation mode where AI translates its English responses into Chinese.
- **Thought Anticipation**: Predicts phrases you might need next based on conversation context.
- **Learning History**: Automatically saves your sessions and corrections locally for review.

## 🛠️ Getting Started

### Local Development
1.  Install dependencies:
    ```bash
    npm install
    ```
2.  Configure environment: Add `API_KEY=your_gemini_api_key` to a `.env` file.
3.  Run project:
    ```bash
    npm run dev
    ```

## 🌐 Deploy to Cloudflare Pages

1.  **Create Repository**: Upload this code to your GitHub.
2.  **Connect to Cloudflare**:
    - Go to **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**.
3.  **Build Settings**:
    - **Build command**: `npm run build`
    - **Build output directory**: `dist`
4.  **Environment Variables**:
    - In **Settings -> Variables**, add `API_KEY`.

## ⚠️ Privacy & Security
- **API Key**: Never commit your API Key to public repositories.
- **Data**: All session data is stored in your browser's `localStorage` and never uploaded to external servers except for the Gemini API processing.

---
Developed with ❤️ by Senior Frontend Engineer using Gemini.
