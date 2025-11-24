// server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 3000;

// OpenAIクライアント
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ミドルウェア
app.use(cors());
app.use(express.json());

// public 配下を静的ファイルとして配信
app.use(express.static(path.join(__dirname, "public")));

// ショート動画構成分析API
app.post("/api/analyze", async (req, res) => {
  try {
    const {
      platform,
      videoUrl,
      scriptText,
      targetAudience,
      goal,
      notes,
    } = req.body;

    if (!videoUrl || !scriptText) {
      return res.status(400).json({
        error: "videoUrl と scriptText は必須です。",
      });
    }

    const inputPayload = {
      platform,
      videoUrl,
      scriptText,
      targetAudience,
      goal,
      notes,
    };

    const instructions = `
あなたはショート動画の構成コンサルタントです。
クリエイターが投稿したショート動画の「冒頭3秒」と全体構成を分析し、
視聴維持率・クリック率を上げるための改善案を日本語で出力してください。

出力は必ず JSON 形式で返してください。
Markdown・文章だけ・箇条書きだけで返さず、厳密な JSON のみを返してください。

JSONの形式は以下の通りです：

{
  "summary": "動画の内容をクリエイター向けに一文で要約",
  "problems": [
    "現状の問題点1",
    "現状の問題点2"
  ],
  "hookAnalysis": {
    "currentHook": "今の冒頭3秒の印象・要約",
    "problems": [
      "冒頭の弱点・改善ポイント1",
      "冒頭の弱点・改善ポイント2"
    ],
    "improvedHookIdeas": [
      "改善後のフック案1（0〜1.5秒で言わせるセリフや画面）",
      "改善後のフック案2"
    ]
  },
  "structureProposal": {
    "currentIssues": [
      "構成上の問題点1",
      "構成上の問題点2"
    ],
    "improvedStructure": [
      {
        "label": "0〜3秒：強いフック",
        "description": "ここで何を見せるかの具体案",
        "exampleLines": ["例のセリフや演出"]
      },
      {
        "label": "3〜5秒：問題提起",
        "description": "～～～",
        "exampleLines": ["～～～"]
      }
    ]
  },
  "titleIdeas": [
    "タイトル案1",
    "タイトル案2",
    "タイトル案3"
  ],
  "hashtagIdeas": [
    "#ハッシュタグ1",
    "#ハッシュタグ2",
    "#ハッシュタグ3"
  ],
  "nextShortTemplates": [
    {
      "name": "パターンA：ストレート解説型",
      "template": "1. フック：～～～ / 2. 問題提起：～～～ / 3. オチ・結論：～～～"
    },
    {
      "name": "パターンB：ビフォーアフター型",
      "template": "1. ビフォー映像：～～～ / 2. 一言ツッコミ：～～～ / 3. アフター映像：～～～"
    }
  ]
}

できるだけ具体的に、クリエイターがそのまま使えるレベルで案を出してください。
    `;

    const response = await client.responses.create({
      model: "gpt-4o-mini",
      instructions,
      input: JSON.stringify(inputPayload),
    });

    const outputText = response.output_text;

    let json;
    try {
      json = JSON.parse(outputText);
    } catch (e) {
      console.error("JSON parse error:", e);
      console.error("Raw output:", outputText);
      return res.status(500).json({
        error:
          "AIからの出力をJSONとして解釈できませんでした。",
        raw: outputText,
      });
    }

    res.json(json);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "サーバー側でエラーが発生しました。",
    });
  }
});

// サーバー起動
app.listen(PORT, () => {
  console.log(`Short Analyzer running on http://localhost:${PORT}`);
});
