# The Hollow Compass

Originally used:

          model: "anthropic/claude-sonnet-4-5",

**For a text adventure with creative writing, no content filters, good instruction-following:**

**Best overall: `deepseek/deepseek-v3.2-20251201`**
DeepSeek V3.2 is currently #1 on OpenRouter's roleplay/creative writing rankings by actual usage. It's excellent at vivid prose, follows complex system prompts reliably, has minimal refusals on dark fantasy content, and is very cheap (~$0.27/M input). The model string for your config is:
```js
model: "deepseek/deepseek-v3.2-20251201",
```

**Runner-up: `deepseek/deepseek-v4-flash-20260423`**
Faster and cheaper ($0.10/$0.20 per million), #2 on the roleplay chart, 1M context. Great if you want snappier responses at the cost of a little depth.

**If you want to stay with Claude:** `anthropic/claude-opus-4-6` is still top-tier for creative writing quality and follows your color-tag system prompt extremely precisely — but it's expensive and has the content restrictions you mentioned.

**What I'd actually recommend for this game:** `deepseek/deepseek-v3.2-20251201`. It's the sweet spot of quality, cost, and creative freedom for interactive fiction specifically.

Just swap one line in `App.jsx`:
```js
model: "deepseek/deepseek-v3.2-20251201",
```
No other changes needed — DeepSeek uses the same OpenAI-compatible message format.
