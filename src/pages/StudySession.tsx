import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Send, Users, Clock, BookOpen,
  Square, Loader2, Circle, Hash, Wifi,
  HelpCircle, MessageSquare, AlertCircle,
  LogOut, XCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { studyRoomService } from "@/services/studyRoomService";
import { chattingService, ChatGroupedResponse, MessageType } from "@/services/chatService";
import { toast } from "@/hooks/use-toast";

// ─── helpers ────────────────────────────────────────────────────────────────

const formatElapsed = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
};

const calcRemaining = (startTime: string, durationMinutes: number) => {
  const end = new Date(startTime).getTime() + durationMinutes * 60 * 1000;
  return Math.max(0, Math.floor((end - Date.now()) / 1000));
};

interface FlatMessage {
  id: string;
  authorId: number;
  author: string;
  text: string;
  isMe: boolean;
  type: MessageType;
}

const flattenGroups = (
  groups: ChatGroupedResponse[],
  currentUsername: string,
  type: MessageType
): FlatMessage[] =>
  groups.flatMap((g) =>
    g.messages.map((text, i) => ({
      id: `${g.userId}-${type}-${i}`,
      authorId: g.userId,
      author: g.username,
      text,
      isMe: g.username === currentUsername,
      type,
    }))
  );

// ─── animation variants ──────────────────────────────────────────────────────

const msgVariant = {
  hidden: { opacity: 0, y: 10, scale: 0.97 },
  show: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: "spring", stiffness: 400, damping: 28 },
  },
};

// ─── component ───────────────────────────────────────────────────────────────

const StudySession = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [chatTab, setChatTab] = useState<"CHAT" | "DOUBT">("CHAT");
  const [input, setInput] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get username and userId from localStorage
  const currentUsername = localStorage.getItem("username") || "";
  const currentUserId = localStorage.getItem("userId") 
    ? Number(localStorage.getItem("userId")) 
    : null;

  // ── Room details ─────────────────────────────────────────────────────────
  const { data: room, isLoading: roomLoading } = useQuery({
    queryKey: ["roomDetails", roomId],
    queryFn: () => studyRoomService.getRoomDetails(Number(roomId)),
    refetchInterval: 30_000,
  });

  // ── Chat messages — poll every 5 s ────────────────────────────────────────
  const { data: chatGroups = [], isLoading: chatLoading } = useQuery({
    queryKey: ["roomMessages", roomId],
    queryFn: () => chattingService.getRoomMessages(Number(roomId)),
    refetchInterval: 5_000,
    enabled: !!roomId,
  });

  // ── Doubt messages — poll every 5 s ──────────────────────────────────────
  const { data: doubtGroups = [], isLoading: doubtLoading } = useQuery({
    queryKey: ["roomDoubts", roomId],
    queryFn: () => chattingService.getRoomDoubts(Number(roomId)),
    refetchInterval: 5_000,
    enabled: !!roomId,
  });

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMutation = useMutation({
    mutationFn: (text: string) =>
      chattingService.sendMessage({
        studyRoomId: Number(roomId),
        message: text,
        messageType: chatTab,
      }),
    onSuccess: () => {
      // Invalidate both queries to refresh messages
      queryClient.invalidateQueries({ queryKey: ["roomMessages", roomId] });
      queryClient.invalidateQueries({ queryKey: ["roomDoubts", roomId] });
      // Clear input
      setInput("");
      // Refocus input for quick follow-up messages
      inputRef.current?.focus();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  // ── End room (creator only) ──────────────────────────────────────────────
  const endMutation = useMutation({
    mutationFn: () => studyRoomService.endRoom(Number(roomId)),
    onSuccess: () => {
      toast({ title: "Session ended", description: "Great work! Room has been closed." });
      queryClient.invalidateQueries({ queryKey: ["myRooms"] });
      queryClient.invalidateQueries({ queryKey: ["participatingRooms"] });
      navigate("/rooms");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to end room",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  // ── Leave room (participants only) ──────────────────────────────────────
  const leaveMutation = useMutation({
    mutationFn: () => studyRoomService.leaveRoom(Number(roomId)),
    onSuccess: () => {
      toast({ title: "Left room", description: "You've left the study session." });
      queryClient.invalidateQueries({ queryKey: ["participatingRooms"] });
      navigate("/rooms");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to leave room",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  // ── Timers ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!room?.startTime || !room?.durationMinutes) return;
    const update = () => setRemaining(calcRemaining(room.startTime!, room.durationMinutes));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [room]);

  // ── Auto-scroll ───────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatGroups, doubtGroups, chatTab]);

  // ── Derived lists ─────────────────────────────────────────────────────────
  const chatMessages = flattenGroups(chatGroups, currentUsername, "CHAT");
  const doubtMessages = flattenGroups(doubtGroups, currentUsername, "DOUBT");
  const activeMessages = chatTab === "CHAT" ? chatMessages : doubtMessages;
  const messagesLoading = chatTab === "CHAT" ? chatLoading : doubtLoading;

  const progressPct = room?.durationMinutes
    ? Math.min(100, (elapsed / (room.durationMinutes * 60)) * 100)
    : 0;

  // Check if current user is the room creator - use ID for reliable comparison
  const isCreator = currentUserId !== null && room?.creator?.id === currentUserId;

  // Debug: log creator check
  useEffect(() => {
    if (room) {
      console.log('🔍 Creator Check Debug:', {
        currentUserId,
        creatorId: room.creator?.id,
        isCreator,
        currentUsername,
        creatorUsername: room.creator?.username,
        comparison: `${currentUserId} === ${room.creator?.id}`,
        result: currentUserId === room.creator?.id
      });
    }
  }, [room, currentUserId, isCreator, currentUsername]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || sendMutation.isPending || room?.status === "ENDED") return;
    sendMutation.mutate(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (roomLoading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Loading session…</p>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)]"
    >
      {/* ── Top Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-xl px-4 py-3 flex items-center justify-between gap-4 shrink-0 mb-4"
      >
        {/* Left */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate("/rooms")}
            className="w-8 h-8 rounded-lg glass-hover flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-foreground truncate">
                {room?.topicName ?? "Study Session"}
              </h2>
              {room?.status === "ACTIVE" ? (
                <span className="flex items-center gap-1 text-xs text-success shrink-0">
                  <Circle className="w-2 h-2 fill-success" /> LIVE
                </span>
              ) : room?.status === "ENDED" ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Circle className="w-2 h-2 fill-muted-foreground" /> ENDED
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              by {room?.creator?.username ?? "Unknown"}
              {isCreator && <span className="ml-1 text-primary">(You)</span>}
            </p>
          </div>
        </div>

        {/* Center — timer chips */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-mono font-semibold text-primary tabular-nums">
              {formatElapsed(elapsed)}
            </span>
          </div>
          {room?.startTime && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
              remaining < 300
                ? "bg-destructive/10 border-destructive/20 text-destructive"
                : "bg-muted border-border text-muted-foreground"
            }`}>
              <Hash className="w-3.5 h-3.5" />
              <span className="text-xs font-mono font-semibold tabular-nums">
                {formatElapsed(remaining)}
              </span>
            </div>
          )}
          {room?.participants != null && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted border border-border text-muted-foreground">
              <Users className="w-3.5 h-3.5" />
              <span className="text-xs font-semibold">{room.participants}</span>
            </div>
          )}
        </div>

        {/* Action Buttons - Both always enabled with different API calls */}
        <div className="flex gap-2 shrink-0">
          {/* End Room Button - Calls endRoom API */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => endMutation.mutate()}
            disabled={endMutation.isPending || room?.status === "ENDED"}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-lg shadow-red-500/20"
          >
            {endMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            {room?.status === "ENDED" ? "Ended" : "End Room"}
          </motion.button>

          {/* Leave Room Button - Calls leaveRoom API */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => leaveMutation.mutate()}
            disabled={leaveMutation.isPending || room?.status === "ENDED"}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-lg shadow-orange-500/20"
          >
            {leaveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            Leave Room
          </motion.button>
        </div>
      </motion.div>

      {/* ── Progress Bar ── */}
      <div className="h-1 rounded-full bg-muted overflow-hidden mb-4 shrink-0">
        <motion.div
          className="h-full rounded-full"
          style={{ background: "var(--gradient-primary)" }}
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* ── Main Layout ── */}
      <div className="flex gap-4 min-h-0 flex-1">

        {/* ── Chat Panel ── */}
        <div className="flex flex-col flex-1 glass rounded-xl overflow-hidden min-h-0">

          {/* CHAT / DOUBT tabs */}
          <div className="flex gap-1 p-3 border-b border-border/50 shrink-0">
            <button
              onClick={() => setChatTab("CHAT")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                chatTab === "CHAT"
                  ? "bg-primary/15 text-primary border border-primary/30"
                  : "text-muted-foreground glass-hover"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Chat
              {chatMessages.length > 0 && (
                <span className="text-xs bg-primary/20 text-primary rounded-full px-1.5 py-0.5 min-w-[1.25rem] text-center leading-4">
                  {chatMessages.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setChatTab("DOUBT")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                chatTab === "DOUBT"
                  ? "bg-warning/15 text-warning border border-warning/30"
                  : "text-muted-foreground glass-hover"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Doubts
              {doubtMessages.length > 0 && (
                <span className="text-xs bg-warning/20 text-warning rounded-full px-1.5 py-0.5 min-w-[1.25rem] text-center leading-4">
                  {doubtMessages.length}
                </span>
              )}
            </button>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border">
            {messagesLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : activeMessages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center h-full gap-3 text-center py-12"
              >
                {chatTab === "CHAT"
                  ? <MessageSquare className="w-10 h-10 text-muted-foreground/40" />
                  : <HelpCircle className="w-10 h-10 text-muted-foreground/40" />}
                <p className="text-sm text-muted-foreground">
                  {chatTab === "CHAT" ? "No messages yet. Say hello!" : "No doubts raised yet."}
                </p>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {activeMessages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    variants={msgVariant}
                    initial="hidden"
                    animate="show"
                    className={`flex ${msg.isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`flex flex-col max-w-[70%] gap-1 ${msg.isMe ? "items-end" : "items-start"}`}>
                      {!msg.isMe && (
                        <span className="text-xs text-muted-foreground px-1">{msg.author}</span>
                      )}
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          msg.isMe
                            ? "text-primary-foreground rounded-br-sm"
                            : chatTab === "DOUBT"
                            ? "bg-warning/10 border border-warning/25 text-foreground rounded-bl-sm"
                            : "glass border border-border/50 text-foreground rounded-bl-sm"
                        }`}
                        style={
                          msg.isMe
                            ? chatTab === "DOUBT"
                              ? { background: "#d97706" }
                              : { background: "var(--gradient-primary)" }
                            : {}
                        }
                      >
                        {chatTab === "DOUBT" && !msg.isMe && (
                          <AlertCircle className="w-3 h-3 inline mr-1.5 text-warning" />
                        )}
                        {msg.text}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="px-4 py-3 border-t border-border/50 shrink-0">
            {room?.status === "ENDED" ? (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground">
                  This session has ended. No new messages can be sent.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                    chatTab === "CHAT"
                      ? "bg-primary/10 text-primary"
                      : "bg-warning/10 text-warning"
                  }`}>
                    {chatTab === "CHAT" ? "💬 Chat" : "❓ Doubt"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {chatTab === "DOUBT" && "This will be visible to all participants"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      chatTab === "CHAT"
                        ? "Type a message… (Enter to send)"
                        : "Describe your doubt… (Enter to send)"
                    }
                    className="flex-1 px-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSend}
                    disabled={!input.trim() || sendMutation.isPending}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-primary-foreground disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-opacity"
                    style={{
                      background: chatTab === "DOUBT"
                        ? "#d97706"
                        : "var(--gradient-primary)",
                    }}
                  >
                    {sendMutation.isPending
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Send className="w-4 h-4" />}
                  </motion.button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="hidden lg:flex flex-col w-64 gap-4"
        >
          {/* Room Info */}
          <div className="glass rounded-xl p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Room Info
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Topic
                </span>
                <span className="text-xs font-medium text-foreground truncate max-w-[120px]">
                  {room?.topicName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Duration
                </span>
                <span className="text-xs font-medium text-foreground">{room?.durationMinutes} min</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5" /> Status
                </span>
                <span className={`text-xs font-semibold ${
                  room?.status === "ACTIVE" ? "text-success" : "text-muted-foreground"
                }`}>
                  {room?.status ?? "UNKNOWN"}
                </span>
              </div>
              {room?.participants != null && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Members
                  </span>
                  <span className="text-xs font-medium text-foreground">{room.participants}</span>
                </div>
              )}
            </div>
          </div>

          {/* Session Timer */}
          <div className="glass rounded-xl p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Session Timer
            </h4>
            <div className="text-center space-y-3">
              <div>
                <p className="text-[10px] text-muted-foreground mb-1">Elapsed</p>
                <p className="font-mono text-xl font-bold text-foreground tabular-nums">
                  {formatElapsed(elapsed)}
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: "var(--gradient-primary)" }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              {room?.startTime && (
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">Remaining</p>
                  <p className={`font-mono text-lg font-bold tabular-nums ${
                    remaining < 300 ? "text-destructive" : "text-muted-foreground"
                  }`}>
                    {formatElapsed(remaining)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Session Stats */}
          <div className="glass rounded-xl p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Session Stats
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" /> Messages
                </span>
                <span className="text-xs font-semibold text-foreground">{chatMessages.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" /> Doubts
                </span>
                <span className={`text-xs font-semibold ${
                  doubtMessages.length > 0 ? "text-warning" : "text-foreground"
                }`}>
                  {doubtMessages.length}
                </span>
              </div>
            </div>
          </div>

          {/* Tags */}
          {room?.tags && room.tags.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Tags</h4>
              <div className="flex flex-wrap gap-1.5">
                {room.tags.map((tag) => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default StudySession;