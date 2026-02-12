import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Bot, Send, Sparkles, User, Lightbulb, Loader2 } from "lucide-react";
import { aiService } from "@/services/aiService";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  id: number;
  role: "user" | "ai";
  text: string;
}

const suggestions = [
  "How can I improve my study consistency?",
  "What's the best time to study DSA?",
  "Analyze my weekly performance",
  "Suggest a study plan for FAANG prep",
];

const AIAssistant = () => {
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: 1, 
      role: "ai", 
      text: "Hey! 👋 I'm your AI study assistant. I can help analyze your performance, suggest improvements, and answer questions about your study habits. What would you like to know?" 
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const msg = text || input;
    if (!msg.trim() || isLoading) return;
    
    const userMsg: Message = { id: Date.now(), role: "user", text: msg };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await aiService.chatWithAI(msg);
      const aiMsg: Message = {
        id: Date.now() + 1,
        role: "ai",
        text: typeof response === "string" ? response : JSON.stringify(response),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error: any) {
      const aiMsg: Message = {
        id: Date.now() + 1,
        role: "ai",
        text: "Sorry, I couldn't process that right now. Please try again later.",
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-6rem)]"
    >
      <div className="mb-4">
        <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-primary" /> AI Assistant
        </h1>
        <p className="text-muted-foreground mt-1">Your personal study coach</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              msg.role === "ai" ? "bg-primary/15 text-primary" : "bg-secondary/15 text-secondary"
            }`}>
              {msg.role === "ai" ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
              msg.role === "ai"
                ? "glass text-foreground rounded-tl-md"
                : "bg-primary text-primary-foreground rounded-tr-md"
            }`}>
              {msg.role === "ai" ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    // Headings
                    h1: ({ node, ...props }) => (
                      <h1 className="text-xl font-bold mt-4 mb-2 text-foreground" {...props} />
                    ),
                    h2: ({ node, ...props }) => (
                      <h2 className="text-lg font-bold mt-3 mb-2 text-foreground" {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3 className="text-base font-semibold mt-3 mb-1 text-foreground" {...props} />
                    ),
                    // Paragraphs
                    p: ({ node, ...props }) => (
                      <p className="mb-3 last:mb-0 text-foreground/90 leading-relaxed" {...props} />
                    ),
                    // Bold text
                    strong: ({ node, ...props }) => (
                      <strong className="font-semibold text-primary" {...props} />
                    ),
                    // Italic text
                    em: ({ node, ...props }) => (
                      <em className="italic text-foreground/80" {...props} />
                    ),
                    // Lists
                    ul: ({ node, ...props }) => (
                      <ul className="list-disc list-outside ml-4 mb-3 space-y-1" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol className="list-decimal list-outside ml-4 mb-3 space-y-1" {...props} />
                    ),
                    li: ({ node, ...props }) => (
                      <li className="text-foreground/90 leading-relaxed" {...props} />
                    ),
                    // Code blocks
                    code: ({ node, inline, ...props }) => 
                      inline ? (
                        <code className="px-1.5 py-0.5 rounded bg-muted text-primary font-mono text-xs" {...props} />
                      ) : (
                        <code className="block px-3 py-2 rounded-lg bg-muted/50 text-foreground font-mono text-xs overflow-x-auto my-2" {...props} />
                      ),
                    pre: ({ node, ...props }) => (
                      <pre className="my-2" {...props} />
                    ),
                    // Blockquotes
                    blockquote: ({ node, ...props }) => (
                      <blockquote className="border-l-4 border-primary/50 pl-4 italic text-foreground/80 my-3" {...props} />
                    ),
                    // Links
                    a: ({ node, ...props }) => (
                      <a className="text-primary hover:underline font-medium" target="_blank" rel="noopener noreferrer" {...props} />
                    ),
                    // Horizontal rule
                    hr: ({ node, ...props }) => (
                      <hr className="my-4 border-border" {...props} />
                    ),
                  }}
                >
                  {msg.text}
                </ReactMarkdown>
              ) : (
                msg.text
              )}
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-3"
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-primary/15 text-primary">
              <Bot className="w-4 h-4" />
            </div>
            <div className="glass px-4 py-3 rounded-2xl rounded-tl-md">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-2 py-3">
          {suggestions.map((s, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              onClick={() => handleSend(s)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs glass-hover text-muted-foreground hover:text-foreground"
            >
              <Lightbulb className="w-3 h-3" /> {s}
            </motion.button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="pt-3 border-t border-border/50">
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about your studies..."
            disabled={isLoading}
            className="flex-1 px-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all disabled:opacity-60"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={isLoading}
            className="p-3 rounded-xl text-primary-foreground glow-primary disabled:opacity-60"
            style={{ background: "var(--gradient-primary)" }}
          >
            <Send className="w-5 h-5" />
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
};

export default AIAssistant;