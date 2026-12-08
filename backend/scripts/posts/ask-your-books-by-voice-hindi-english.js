// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/ask-your-books-by-voice-hindi-english.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "ask-your-books-by-voice-hindi-english",
  title: "Ask Your Books by Voice: Get Answers About Your Business in Hindi or English",
  excerpt: "No reports, no filters. Tap the mic in Bookwisely, say your question in Hindi or English, and get a short answer from your own invoices, which you can also listen to. Here is how Ask your books works.",
  tags: ["ask your books", "voice", "ai assistant"],
  coverImage: `${SITE}/blog-images/voice-ask-1-dialog.jpg`,
  seoTitle: "Ask Your Books by Voice in Hindi or English | Bookwisely",
  seoDescription: "Speak or type a question like 'Who owes me the most?' and Bookwisely answers from your own invoices. Use a Hindi or English mic and listen to the answer.",
  authorName: "Bookwisely Team",
  content: `Reports are useful, but they ask you to know where to look. If you run a shop, a workshop or a small office, you just want to ask: *"Who owes me the most?"* and get an answer.

That is **Ask your books**. You type or speak a question, and Bookwisely answers in a few short lines, using the figures in your own account. This guide shows how to use it with your voice, in Hindi or English.

> Ask your books is part of the **Premium** plan. See [what each plan includes](/blog/bookwise-premium-plan-features-and-price).

## Open it in one tap

Press the **Ask** button at the top of any page in Bookwisely. A window opens with six example questions and a box to type in. Tap an example to try it, or write your own.

${img("voice-ask-1-dialog", "The Ask your books window with example questions, a microphone button and a language switch")}

## Speak instead of typing

Next to the box you will see a **microphone** and a small **language switch**, **EN** for English and **हिं** for Hindi.

1. Choose the language you will speak in.
2. Tap the **microphone** and allow microphone access if your browser asks.
3. Say your question out loud, for example *"What is overdue?"*
4. Your words appear in the box and the question is sent. You can also edit the text and send it yourself.

${img("voice-ask-2-language", "The language switch set to Hindi next to the microphone button")}

Your phone or browser turns your speech into text. This works best in Chrome and on Android. If you see a message that the microphone is blocked, allow it in the browser's site settings and try again.

## Listen to the answer

Under every answer there is a **Listen** button. Tap it and your device reads the answer aloud. This is handy when your hands are busy, or when you would rather listen than read. Tap it again to stop.

${img("voice-ask-3-answer", "An answer in Ask your books with a Listen button underneath")}

## Where the answers come from

Ask your books is built to be careful with money:

- **The numbers are worked out from your own invoices, payments, expenses and purchases.** They are calculated before the assistant writes anything.
- **The AI only puts the answer into plain words.** It is told to answer from your figures and not to make numbers up.
- If your records do not contain the answer, it says so and points you to the right page, such as Invoices, Parties, Expenses, Reports or GST filing.
- The footer of the window says it plainly: answers come from your own records.

If the AI assistant is busy, Bookwisely still answers the common questions, such as who owes you, what is overdue and how much GST you owe, with a simpler built-in answer.

## What you can ask

These are the questions it handles best. Our next guide, [10 questions that solve money problems](/blog/ask-your-books-10-questions-solve-money-problems), goes through them one by one.

- *Who owes me the most?*
- *What is overdue?*
- *How much did I bill this month?*
- *What did I spend this month?*
- *Who are my best customers?*
- *How much GST do I owe this month?*

Keep questions short and plain, one at a time. If the answer is not what you expected, ask again in different words.

## Voice also works for invoices

Asking questions is one use of your voice. You can also create a whole invoice by speaking. See [Create a GST invoice by speaking in Hindi or English](/blog/create-gst-invoice-by-speaking-hindi-english).

## Frequently asked questions

**Does it work in Hindi?**
You can switch the microphone to Hindi (हिं) and speak your question. Speech recognition depends on your browser and device, so test it once on yours.

**Is my voice recorded or stored?**
Bookwisely does not receive or store your voice. Your browser turns your speech into text, and only that text is sent as your question. Speech recognition is provided by your browser, so its own privacy rules apply to the audio.

**Can it change my data?**
No. Ask your books only reads and answers. It cannot create, edit or delete anything.

**Why does it say it cannot answer?**
The question may need information that is not in your books yet, such as invoices that have not been created. Try one of the example questions, or open the page it suggests.

**Which devices work?**
Any modern phone, tablet or computer with a browser. Voice input works best in Chrome. You can always type instead.

## Try it

Press **Ask** in Bookwisely and tap the microphone. If you do not have an account yet, [create your first invoice](/blog/how-to-create-a-gst-invoice-in-bookwise-step-by-step) and you will have something to ask about.
`,
};
