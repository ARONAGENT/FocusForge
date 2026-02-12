import { motion } from "framer-motion";
import { Mail, CheckCircle, XCircle, Clock, Loader2, UserPlus, X, Send } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invitationService, Invitation } from "@/services/invitationService";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

const backdropVariants = { hidden: { opacity: 0 }, visible: { opacity: 1 } };
const modalVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 25 } },
  exit: { opacity: 0, scale: 0.95, y: 10, transition: { duration: 0.15 } },
};

const InviteModal = ({ onClose }: { onClose: () => void }) => {
  const [studyRoomId, setStudyRoomId] = useState("");
  const [inviteeId, setInviteeId] = useState("");

  const sendMutation = useMutation({
    mutationFn: invitationService.sendInvitation,
    onSuccess: () => {
      toast({ title: "Invitation sent!", description: "Your friend will receive the invitation shortly." });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send invitation",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyRoomId || !inviteeId) return;
    sendMutation.mutate({ studyRoomId: Number(studyRoomId), inviteeId: Number(inviteeId) });
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      variants={backdropVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
    >
      <motion.div className="absolute inset-0 bg-background/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="relative glass rounded-2xl p-6 w-full max-w-md shadow-2xl border border-primary/10"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--gradient-primary)" }}>
              <UserPlus className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Invite a Friend</h2>
              <p className="text-xs text-muted-foreground">Send a study room invitation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg glass-hover flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Study Room ID</label>
            <input
              type="number" value={studyRoomId}
              onChange={(e) => setStudyRoomId(e.target.value)}
              placeholder="Enter room ID" required min={1}
              className="w-full px-4 py-2.5 rounded-xl bg-background/50 border border-border focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm text-foreground placeholder:text-muted-foreground transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Invitee ID</label>
            <input
              type="number" value={inviteeId}
              onChange={(e) => setInviteeId(e.target.value)}
              placeholder="Enter user ID to invite" required min={1}
              className="w-full px-4 py-2.5 rounded-xl bg-background/50 border border-border focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm text-foreground placeholder:text-muted-foreground transition-all"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium glass-hover text-muted-foreground transition-all">
              Cancel
            </button>
            <motion.button
              type="submit"
              disabled={sendMutation.isPending || !studyRoomId || !inviteeId}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-primary-foreground disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              style={{ background: "var(--gradient-primary)" }}
            >
              {sendMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {sendMutation.isPending ? "Sending..." : "Send Invite"}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

const Invitations = () => {
  const [tab, setTab] = useState<"pending" | "sent">("pending");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: pendingInvites = [], isLoading: pendingLoading } = useQuery({
    queryKey: ['pendingInvitations'],
    queryFn: invitationService.getPendingInvitations,
  });

  const respondMutation = useMutation({
    mutationFn: invitationService.respondToInvitation,
    onSuccess: (_, variables) => {
      toast({
        title: variables.accept ? "Invitation accepted!" : "Invitation declined",
        description: variables.accept
          ? "The room will appear in your Study Rooms list."
          : "Invitation has been declined",
      });
      // Refresh pending invitations list
      queryClient.invalidateQueries({ queryKey: ['pendingInvitations'] });
      // ⬇ This is the key line — forces the Rooms page to re-fetch so the
      //   accepted room shows up immediately without a manual refresh
      queryClient.invalidateQueries({ queryKey: ['participatingRooms'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to respond",
        description: error.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  return (
    <>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        {/* Header */}
        <motion.div variants={item} className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Invitations</h1>
            <p className="text-muted-foreground mt-1">Manage your study room invitations</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-primary-foreground shrink-0 shadow-md"
            style={{ background: "var(--gradient-primary)" }}
          >
            <UserPlus className="w-4 h-4" />
            Invite Friends
          </motion.button>
        </motion.div>

        {/* Tabs */}
        <motion.div variants={item} className="flex gap-2">
          {(["pending", "sent"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all capitalize ${
                tab === t ? "bg-primary/15 text-primary border border-primary/30" : "glass-hover text-muted-foreground"
              }`}
            >
              {t === "pending" ? `Pending (${pendingInvites.length})` : "Sent"}
            </button>
          ))}
        </motion.div>

        {tab === "pending" ? (
          pendingLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : pendingInvites.length > 0 ? (
            <motion.div variants={container} className="space-y-3">
              {pendingInvites.map((invite: Invitation) => (
                <motion.div key={invite.id} variants={item} className="glass rounded-xl p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-foreground text-lg">
                        {invite.studyRoom?.topicName ?? "Study Room"}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Invited by {invite.inviter?.username ?? "someone"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                        Room ID: {invite.studyRoom?.id}
                      </p>
                      {invite.studyRoom?.durationMinutes && (
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {invite.studyRoom.durationMinutes} min
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        disabled={respondMutation.isPending}
                        onClick={() => respondMutation.mutate({ invitationId: invite.id, accept: true })}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-primary-foreground disabled:opacity-70"
                        style={{ background: "var(--gradient-primary)" }}
                      >
                        {respondMutation.isPending
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <CheckCircle className="w-4 h-4" />}
                        Accept
                      </motion.button>
                      <button
                        disabled={respondMutation.isPending}
                        onClick={() => respondMutation.mutate({ invitationId: invite.id, accept: false })}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium glass-hover text-muted-foreground hover:text-destructive disabled:opacity-70"
                      >
                        <XCircle className="w-4 h-4" /> Decline
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
              <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No pending invitations</h3>
              <p className="text-muted-foreground mt-1">You're all caught up!</p>
            </motion.div>
          )
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">Sent invitations</h3>
            <p className="text-muted-foreground mt-1">Select a room to view sent invitations</p>
          </motion.div>
        )}
      </motion.div>

      {showInviteModal && <InviteModal onClose={() => setShowInviteModal(false)} />}
    </>
  );
};

export default Invitations;