import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Search, Users, Clock, BookOpen,
  LayoutGrid, List, Loader2, Play, Copy, Check,
  LogIn, Mail,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { studyRoomService, StudyRoom } from "@/services/studyRoomService";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

type RoomStatus = "ACTIVE" | "PENDING" | "ENDED";

const statusStyles: Record<RoomStatus, string> = {
  ACTIVE: "bg-success/15 text-success",
  PENDING: "bg-warning/15 text-warning",
  ENDED: "bg-muted text-muted-foreground",
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

const Rooms = () => {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filter, setFilter] = useState<"all" | "my" | "participating">("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newTopic, setNewTopic] = useState("");
  const [newDuration, setNewDuration] = useState(60);
  const [startingRoomId, setStartingRoomId] = useState<number | null>(null);
  const [joiningRoomId, setJoiningRoomId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // ── Queries ──────────────────────────────────────────────────────────────

  const { data: myRooms = [], isLoading: myLoading } = useQuery({
    queryKey: ['myRooms'],
    queryFn: studyRoomService.getMyCreatedRooms,
  });

  // Returns ALL rooms the user is a participant in — including via accepted invitations.
  // Polls every 15s so newly accepted invitations appear automatically.
  const { data: participatingRooms = [], isLoading: partLoading } = useQuery({
    queryKey: ['participatingRooms'],
    queryFn: studyRoomService.getParticipatingRooms,
    refetchInterval: 15_000,
  });

  // ── Mutations ─────────────────────────────────────────────────────────────

  const createMutation = useMutation({
    mutationFn: studyRoomService.createRoom,
    onSuccess: () => {
      toast({ title: "Room created!", description: "Your study room has been created." });
      queryClient.invalidateQueries({ queryKey: ['myRooms'] });
      setShowCreate(false);
      setNewTopic("");
      setNewDuration(60);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create room",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const startMutation = useMutation({
    mutationFn: (roomId: number) => studyRoomService.startRoom(roomId),
    onSuccess: (_, roomId) => {
      toast({ title: "Room started!", description: "Entering study session..." });
      queryClient.invalidateQueries({ queryKey: ['myRooms'] });
      queryClient.invalidateQueries({ queryKey: ['participatingRooms'] });
      navigate(`/rooms/${roomId}/session`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to start room",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
      setStartingRoomId(null);
    },
  });

  // Called when an invited user clicks "Join Session" on an ACTIVE room
  const joinMutation = useMutation({
    mutationFn: (roomId: number) => studyRoomService.joinRoom(roomId),
    onSuccess: (_, roomId) => {
      toast({ title: "Joined!", description: "You've entered the study session." });
      queryClient.invalidateQueries({ queryKey: ['participatingRooms'] });
      navigate(`/rooms/${roomId}/session`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to join room",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
      setJoiningRoomId(null);
    },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleStartRoom = (e: React.MouseEvent, roomId: number) => {
    e.stopPropagation();
    setStartingRoomId(roomId);
    startMutation.mutate(roomId);
  };

  const handleJoinRoom = (e: React.MouseEvent, roomId: number) => {
    e.stopPropagation();
    setJoiningRoomId(roomId);
    joinMutation.mutate(roomId);
  };

  const handleEnterSession = (e: React.MouseEvent, roomId: number) => {
    e.stopPropagation();
    navigate(`/rooms/${roomId}/session`);
  };

  const handleCopyId = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    navigator.clipboard.writeText(String(id));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // ── Derived data ──────────────────────────────────────────────────────────

  const isLoading = myLoading || partLoading;

  const allRooms = [...myRooms, ...participatingRooms].reduce((acc: StudyRoom[], room) => {
    if (!acc.find(r => r.id === room.id)) acc.push(room);
    return acc;
  }, []);

  const filtered = allRooms
    .filter((room) => {
      if (filter === "my") return myRooms.some(r => r.id === room.id);
      if (filter === "participating") return participatingRooms.some(r => r.id === room.id);
      return true;
    })
    .filter((room) =>
      room.topicName.toLowerCase().includes(search.toLowerCase())
    );

  const isMyRoom = (room: StudyRoom) => myRooms.some(r => r.id === room.id);
  const isParticipating = (room: StudyRoom) => participatingRooms.some(r => r.id === room.id);

  // ── Button logic ──────────────────────────────────────────────────────────
  // Case 1: Creator + PENDING           → "Start Room"
  // Case 2: Creator/Participant + ACTIVE → "Enter Session" (already in)
  // Case 3: Invited + ACTIVE, not joined → "Join Session" (calls joinRoom API)
  // Case 4: Invited + PENDING            → "Invited" badge (waiting for creator)
  const renderActionButton = (room: StudyRoom) => {
    const mine = isMyRoom(room);
    const participating = isParticipating(room);

    if (mine && room.status === "PENDING") {
      return (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => handleStartRoom(e, room.id)}
          disabled={startingRoomId === room.id}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary-foreground disabled:opacity-70 shadow-md"
          style={{ background: "var(--gradient-primary)" }}
        >
          {startingRoomId === room.id
            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
            : <Play className="w-3.5 h-3.5 fill-current" />}
          {startingRoomId === room.id ? "Starting…" : "Start Room"}
        </motion.button>
      );
    }

    if (room.status === "ACTIVE" && (mine || participating)) {
      return (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => handleEnterSession(e, room.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success/15 text-success border border-success/30 hover:bg-success/25 transition-colors"
        >
          <Users className="w-3.5 h-3.5" />
          Enter Session
        </motion.button>
      );
    }

    if (room.status === "ACTIVE" && !mine && !participating) {
      return (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => handleJoinRoom(e, room.id)}
          disabled={joiningRoomId === room.id}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary-foreground disabled:opacity-70 shadow-md"
          style={{ background: "var(--gradient-primary)" }}
        >
          {joiningRoomId === room.id
            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
            : <LogIn className="w-3.5 h-3.5" />}
          {joiningRoomId === room.id ? "Joining…" : "Join Session"}
        </motion.button>
      );
    }

    if (room.status === "PENDING" && !mine && participating) {
      return (
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary/10 text-primary border border-primary/20">
          <Mail className="w-3.5 h-3.5" />
          Invited
        </span>
      );
    }

    return null;
  };

  // ── JSX ───────────────────────────────────────────────────────────────────

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Study Rooms</h1>
          <p className="text-muted-foreground mt-1">Find or create a study session</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-primary-foreground glow-primary"
          style={{ background: "var(--gradient-primary)" }}
        >
          <Plus className="w-4 h-4" /> Create Room
        </motion.button>
      </motion.div>

      {/* Create Room Inline */}
      {showCreate && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="glass rounded-2xl p-6"
        >
          <h3 className="text-lg font-display font-semibold text-foreground mb-4">Create Study Room</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({ topicName: newTopic, durationMinutes: newDuration });
            }}
            className="space-y-4"
          >
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Topic</label>
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                placeholder="e.g. DSA Marathon"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Duration: {newDuration} min</label>
              <input
                type="range" min={15} max={480} step={15}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={createMutation.isPending}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-primary-foreground glow-primary disabled:opacity-70"
                style={{ background: "var(--gradient-primary)" }}
              >
                {createMutation.isPending
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Plus className="w-4 h-4" />}
                Create
              </motion.button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-medium glass-hover"
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Filters */}
      <motion.div variants={item} className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rooms..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "my", "participating"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all capitalize ${
                filter === f ? "bg-primary/15 text-primary border border-primary/30" : "glass-hover"
              }`}
            >
              {f === "my" ? "My Rooms" : f === "participating" ? "Invited" : "All"}
            </button>
          ))}
          <div className="hidden sm:flex border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => setView("grid")}
              className={`p-2.5 transition-all ${view === "grid" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView("list")}
              className={`p-2.5 transition-all ${view === "list" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Room Cards */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      ) : (
        <>
          <motion.div
            variants={container}
            className={view === "grid" ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-3"}
          >
            {filtered.map((room) => (
              <motion.div
                key={room.id}
                variants={item}
                whileHover={{ y: -4 }}
                className="glass-hover rounded-xl p-5 cursor-pointer group relative"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusStyles[room.status] || "bg-muted text-muted-foreground"}`}>
                    {room.status}
                  </span>
                  {room.participants != null && room.maxParticipants != null && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      <span className="text-xs">{room.participants}/{room.maxParticipants}</span>
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                  {room.topicName}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">by {room.creator?.username ?? "Unknown"}</p>

                {/* Copyable Room ID chip */}
                <button
                  onClick={(e) => handleCopyId(e, room.id)}
                  className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-md bg-muted border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/8 transition-all"
                >
                  {copiedId === room.id
                    ? <Check className="w-3 h-3 text-success" />
                    : <Copy className="w-3 h-3" />}
                  <span className="font-mono">Room ID: {room.id}</span>
                </button>

                {room.tags && room.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {room.tags.map((tag) => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Clock className="w-3.5 h-3.5" />
                      {room.durationMinutes} min
                    </div>
                    {room.startTime && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <BookOpen className="w-3.5 h-3.5" />
                        {new Date(room.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </div>
                    )}
                  </div>

                  {renderActionButton(room)}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {filtered.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No rooms found</h3>
              <p className="text-muted-foreground mt-1">Try adjusting your filters or create a new room</p>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
};

export default Rooms;