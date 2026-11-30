import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Archive,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Facebook,
  FileText,
  Hash,
  Instagram,
  Linkedin,
  Megaphone,
  Mic,
  MicOff,
  Paperclip,
  Pencil,
  Phone,
  PhoneOff,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Twitter,
  Users,
  Video,
  VideoOff,
  X,
  Youtube,
} from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../api/router";
import type { Session } from "@contracts/session";
import { TORA_PRINT_CREDIT } from "@contracts/brand";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

type CallMode = "audio" | "video";
type SignalPayload = {
  mode?: CallMode;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  group?: boolean;
  channelId?: number;
};
type AttachmentMeta = {
  name: string;
  mime: string;
  size: number;
  dataUrl: string;
};
type ConnectOutputs = inferRouterOutputs<AppRouter>["connect"];
type MessageItem = ConnectOutputs["messages"][number];
type ChannelItem = ConnectOutputs["channels"][number];
type GroupCallPeer = {
  userId: number;
  name: string;
  connection: RTCPeerConnection;
  stream: MediaStream | null;
};
type GroupCallState = {
  channelId: number;
  channelName: string;
  mode: CallMode;
  initiator: boolean;
  peers: Map<number, GroupCallPeer>;
};
type SoloCallState = {
  peerId: number;
  peerName: string;
  mode: CallMode;
  status: "incoming" | "connecting" | "active";
};

const SOCIAL_PRESETS: Record<string, { icon: typeof Facebook; fr: string; ar: string }> = {
  facebook: { icon: Facebook, fr: "Facebook", ar: "فيسبوك" },
  instagram: { icon: Instagram, fr: "Instagram", ar: "إنستغرام" },
  whatsapp: { icon: Megaphone, fr: "WhatsApp", ar: "واتساب" },
  linkedin: { icon: Linkedin, fr: "LinkedIn", ar: "لينكدإن" },
  youtube: { icon: Youtube, fr: "YouTube", ar: "يوتيوب" },
  telegram: { icon: Send, fr: "Telegram", ar: "تيليغرام" },
  x: { icon: Twitter, fr: "X (Twitter)", ar: "إكس" },
};

function fmtTime(value: string | Date) {
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ConnectPage({ session }: { session: Session }) {
  const { t, language } = usePreferences();
  const utils = trpc.useUtils();
  const channels = trpc.connect.channels.useQuery(undefined, {
    refetchInterval: 5000,
  });
  const contacts = trpc.connect.contacts.useQuery();
  const socialLinks = trpc.connect.socialLinks.useQuery();
  const suggestedGroups = trpc.connect.suggestedGroups.useQuery(undefined, {
    enabled: session.role !== "member",
  });

  const [channelId, setChannelId] = useState<number>(0);
  const [body, setBody] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [showChatSearch, setShowChatSearch] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showSocialSettings, setShowSocialSettings] = useState(false);
  const [groupForm, setGroupForm] = useState({
    name: "",
    description: "",
    icon: "",
    memberIds: [] as number[],
    adminId: 0,
  });
  const [editGroup, setEditGroup] = useState<{
    name: string;
    description: string;
    icon: string;
  } | null>(null);
  const [addMemberId, setAddMemberId] = useState(0);
  const [replyTo, setReplyTo] = useState<MessageItem | null>(null);
  const [attachment, setAttachment] = useState<AttachmentMeta | null>(null);
  const [recording, setRecording] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [mentionFilter, setMentionFilter] = useState("");
  const [notify, setNotify] = useState(false);
  const [afterId, setAfterId] = useState(0);
  const [mediaError, setMediaError] = useState("");
  const [soloCall, setSoloCall] = useState<SoloCallState | null>(null);
  const [groupCall, setGroupCall] = useState<GroupCallState | null>(null);
  const [sharing, setSharing] = useState(false);

  const activeChannel = useMemo(
    () => channels.data?.find(c => c.id === channelId) || null,
    [channels.data, channelId]
  );
  const isManager = session.role === "owner" || session.role === "admin" || session.role === "manager";
  const canManageGroup =
    !!activeChannel &&
    (session.role === "owner" ||
      session.role === "admin" ||
      activeChannel.myRole === "admin" ||
      activeChannel.adminId === session.id);

  const messages = trpc.connect.messages.useQuery(
    { channelId, limit: 100 },
    { enabled: channelId > 0, refetchInterval: 3000 }
  );
  const signals = trpc.connect.signals.useQuery(
    { afterId },
    { refetchInterval: soloCall || groupCall ? 1200 : 5000 }
  );

  const sendMessage = trpc.connect.sendMessage.useMutation({
    onSuccess: async () => {
      setBody("");
      setReplyTo(null);
      setAttachment(null);
      setMentionsOpen(false);
      await utils.connect.messages.invalidate();
      await utils.connect.channels.invalidate();
    },
  });
  const markRead = trpc.connect.markRead.useMutation({
    onSuccess: async () => {
      await utils.connect.channels.invalidate();
    },
  });
  const createGroup = trpc.connect.createGroup.useMutation({
    onSuccess: async result => {
      setShowGroupForm(false);
      setGroupForm({ name: "", description: "", icon: "", memberIds: [], adminId: 0 });
      await utils.connect.channels.invalidate();
      await utils.connect.suggestedGroups.invalidate();
      setChannelId(result.id);
    },
  });
  const createSuggestedGroup = trpc.connect.createSuggestedGroup.useMutation({
    onSuccess: async result => {
      await utils.connect.channels.invalidate();
      await utils.connect.suggestedGroups.invalidate();
      setShowSuggestions(false);
      setChannelId(result.id);
    },
  });
  const updateGroup = trpc.connect.updateGroup.useMutation({
    onSuccess: async () => {
      setEditGroup(null);
      await utils.connect.channels.invalidate();
    },
  });
  const addMembers = trpc.connect.addMembers.useMutation({
    onSuccess: async result => {
      setAddMemberId(0);
      await utils.connect.channels.invalidate();
      if (!result.added) window.alert(t("المستخدم عضو أصلاً في المجموعة.", "Cet utilisateur est déjà membre du groupe."));
    },
  });
  const removeMember = trpc.connect.removeMember.useMutation({
    onSuccess: async () => {
      await utils.connect.channels.invalidate();
    },
  });
  const setMemberRole = trpc.connect.setMemberRole.useMutation({
    onSuccess: async () => {
      await utils.connect.channels.invalidate();
    },
  });
  const archiveGroup = trpc.connect.archiveGroup.useMutation({
    onSuccess: async () => {
      setChannelId(0);
      setShowGroupInfo(false);
      await utils.connect.channels.invalidate();
    },
  });
  const openDirect = trpc.connect.openDirect.useMutation({
    onSuccess: async result => {
      await utils.connect.channels.invalidate();
      setChannelId(result.id);
    },
  });
  const togglePin = trpc.connect.togglePin.useMutation({
    onSuccess: async () => {
      await utils.connect.messages.invalidate();
    },
  });
  const saveSocialLink = trpc.connect.saveSocialLink.useMutation({
    onSuccess: async () => {
      await utils.connect.socialLinks.invalidate();
    },
  });
  const sendSignal = trpc.connect.sendSignal.useMutation();

  // WebRTC refs (solo 1:1 + group mesh)
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const peerVideoRefs = useRef(new Map<number, HTMLVideoElement>());
  const messageEnd = useRef<HTMLDivElement>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const screenStream = useRef<MediaStream | null>(null);
  const pendingOffer = useRef<RTCSessionDescriptionInit | null>(null);
  const iceQueue = useRef<RTCIceCandidateInit[]>([]);
  const processing = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const soloCallRef = useRef<SoloCallState | null>(null);
  const groupCallRef = useRef<GroupCallState | null>(null);
  soloCallRef.current = soloCall;
  groupCallRef.current = groupCall;

  useEffect(() => {
    if (!channelId && channels.data?.length) setChannelId(channels.data[0].id);
  }, [channels.data, channelId]);
  useEffect(() => {
    messageEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length, channelId]);
  useEffect(() => {
    if (!notify || !messages.data?.length || !document.hidden) return;
    const last = messages.data[messages.data.length - 1];
    if (last.senderId === session.id || last.id <= notifiedId.current) return;
    notifiedId.current = last.id;
    const channel = channels.data?.find(c => c.id === last.channelId);
    new Notification(`${last.sender} · ${channel?.name || "CONNECT"}`, {
      body: (last.attachment as AttachmentMeta | null)?.name || last.body.slice(0, 120),
    });
  }, [messages.data, notify, channels.data, session.id]);
  useEffect(() => {
    const rows = messages.data;
    if (!rows?.length || !channelId) return;
    const last = rows[rows.length - 1];
    if (last.senderId !== session.id) markRead.mutate({ channelId, beforeId: last.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.data, channelId]);
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach(track => track.stop());
      peer.current?.close();
    },
    []
  );

  const notifiedId = useRef(0);

  function signal(
    recipientId: number,
    kind: "invite" | "accept" | "decline" | "offer" | "answer" | "ice" | "end",
    payload?: SignalPayload
  ) {
    sendSignal.mutate({ recipientId, kind, payload });
  }

  async function setupPeer(peerId: number, mode: CallMode) {
    setMediaError("");
    const media = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode === "video",
    });
    stream.current = media;
    if (localVideo.current) localVideo.current.srcObject = media;
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    peer.current = connection;
    media.getTracks().forEach(track => connection.addTrack(track, media));
    connection.onicecandidate = event => {
      if (event.candidate)
        signal(peerId, "ice", { candidate: event.candidate.toJSON() });
    };
    connection.ontrack = event => {
      if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0];
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "connected")
        setSoloCall(current =>
          current ? { ...current, status: "active" } : null
        );
    };
    return connection;
  }

  async function consumeOffer(offer: RTCSessionDescriptionInit, peerId: number) {
    const connection = peer.current;
    if (!connection) {
      pendingOffer.current = offer;
      return;
    }
    await connection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await connection.createAnswer();
    await connection.setLocalDescription(answer);
    signal(peerId, "answer", { sdp: answer });
    for (const candidate of iceQueue.current)
      await connection.addIceCandidate(candidate);
    iceQueue.current = [];
  }

  async function startSoloCall(peerId: number, peerName: string, mode: CallMode) {
    try {
      setSoloCall({ peerId, peerName, mode, status: "connecting" });
      await setupPeer(peerId, mode);
      signal(peerId, "invite", { mode });
      const offer = await peer.current!.createOffer();
      await peer.current!.setLocalDescription(offer);
      signal(peerId, "offer", { sdp: offer });
    } catch {
      setMediaError(
        t(
          "تعذر الوصول إلى الميكروفون أو الكاميرا. تحقق من الأذونات وHTTPS.",
          "Accès micro/caméra impossible. Vérifiez les permissions et HTTPS."
        )
      );
    }
  }

  async function acceptSoloCall() {
    if (!soloCall) return;
    try {
      setSoloCall({ ...soloCall, status: "connecting" });
      await setupPeer(soloCall.peerId, soloCall.mode);
      signal(soloCall.peerId, "accept", { mode: soloCall.mode });
      if (pendingOffer.current) {
        const offer = pendingOffer.current;
        pendingOffer.current = null;
        await consumeOffer(offer, soloCall.peerId);
      }
    } catch {
      setMediaError(
        t(
          "تعذر بدء المكالمة. امنح أذونات الجهاز المطلوبة.",
          "Impossible de démarrer l'appel. Autorisez le micro et la caméra."
        )
      );
    }
  }

  function endSoloCall(notify = true) {
    if (notify && soloCall) signal(soloCall.peerId, "end");
    peer.current?.close();
    peer.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    pendingOffer.current = null;
    iceQueue.current = [];
    setSoloCall(null);
    setMediaError("");
  }

  // ---- Group calls : maillage en étoile via le serveur de signalement ----
  function attachPeerVideo(userId: number, remote: MediaStream) {
    const video = peerVideoRefs.current.get(userId);
    if (video) video.srcObject = remote;
  }

  async function getCallMedia(mode: CallMode) {
    const media = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode === "video",
    });
    stream.current = media;
    if (localVideo.current) localVideo.current.srcObject = media;
    return media;
  }

  function buildGroupPeer(userId: number, media: MediaStream) {
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    media.getTracks().forEach(track => connection.addTrack(track, media));
    connection.onicecandidate = event => {
      if (event.candidate)
        signal(userId, "ice", {
          candidate: event.candidate.toJSON(),
          group: true,
          channelId: groupCallRef.current?.channelId,
        });
    };
    connection.ontrack = event => {
      const remote = event.streams[0];
      const current = groupCallRef.current;
      if (!current) return;
      const target = current.peers.get(userId);
      if (target) {
        target.stream = remote;
        current.peers.set(userId, target);
        setGroupCall({ ...current, peers: new Map(current.peers) });
      }
      attachPeerVideo(userId, remote);
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") dropGroupPeer(userId, false);
    };
    return connection;
  }

  async function startGroupCall(channel: ChannelItem, mode: CallMode) {
    try {
      const media = await getCallMedia(mode);
      const peers = new Map<number, GroupCallPeer>();
      setGroupCall({
        channelId: channel.id,
        channelName: channel.name,
        mode,
        initiator: true,
        peers,
      });
      for (const member of channel.members) {
        if (member.userId === session.id) continue;
        const connection = buildGroupPeer(member.userId, media);
        peers.set(member.userId, { userId: member.userId, name: member.name, connection, stream: null });
        signal(member.userId, "invite", { mode, group: true, channelId: channel.id });
        const offer = await connection.createOffer();
        await connection.setLocalDescription(offer);
        signal(member.userId, "offer", { sdp: offer, group: true, channelId: channel.id });
      }
      setGroupCall({ channelId: channel.id, channelName: channel.name, mode, initiator: true, peers: new Map(peers) });
    } catch {
      setMediaError(
        t("تعذر بدء الاجتماع الجماعي. تحقق من الأذونات.", "Impossible de démarrer la réunion. Vérifiez les permissions.")
      );
      endGroupCall(false);
    }
  }

  async function acceptGroupCall(inviterId: number, channelId: number, mode: CallMode) {
    try {
      const channel = channels.data?.find(c => c.id === channelId);
      const inviterName =
        channel?.members.find(m => m.userId === inviterId)?.name ||
        contacts.data?.find(c => c.id === inviterId)?.name ||
        `#${inviterId}`;
      const media = await getCallMedia(mode);
      const connection = buildGroupPeer(inviterId, media);
      const peers = new Map<number, GroupCallPeer>();
      peers.set(inviterId, { userId: inviterId, name: inviterName, connection, stream: null });
      setGroupCall({
        channelId,
        channelName: channel?.name || t("اجتماع جماعي", "Réunion de groupe"),
        mode,
        initiator: false,
        peers,
      });
      signal(inviterId, "accept", { mode, group: true, channelId });
    } catch {
      setMediaError(
        t("تعذر الانضمام إلى الاجتماع. امنح أذونات الجهاز.", "Impossible de rejoindre. Autorisez micro et caméra.")
      );
    }
  }

  async function consumeGroupOffer(fromId: number, offer: RTCSessionDescriptionInit, channelId: number) {
    const current = groupCallRef.current;
    if (!current) return;
    let target = current.peers.get(fromId);
    if (!target) {
      const media = stream.current;
      if (!media) return;
      const name =
        current.peers.get(fromId)?.name ||
        channels.data?.find(c => c.id === channelId)?.members.find(m => m.userId === fromId)?.name ||
        contacts.data?.find(c => c.id === fromId)?.name ||
        `#${fromId}`;
      const connection = buildGroupPeer(fromId, media);
      target = { userId: fromId, name, connection, stream: null };
      current.peers.set(fromId, target);
      setGroupCall({ ...current, peers: new Map(current.peers) });
    }
    await target.connection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await target.connection.createAnswer();
    await target.connection.setLocalDescription(answer);
    signal(fromId, "answer", { sdp: answer, group: true, channelId });
  }

  function dropGroupPeer(userId: number, notify = true) {
    const current = groupCallRef.current;
    if (!current) return;
    if (notify) signal(userId, "end", { group: true, channelId: current.channelId });
    const target = current.peers.get(userId);
    target?.connection.close();
    current.peers.delete(userId);
    const video = peerVideoRefs.current.get(userId);
    if (video) video.srcObject = null;
    if (!current.peers.size) endGroupCall(false);
    else setGroupCall({ ...current, peers: new Map(current.peers) });
  }

  function endGroupCall(notify = true) {
    const current = groupCallRef.current;
    if (current) {
      for (const [userId, target] of current.peers) {
        if (notify) signal(userId, "end", { group: true, channelId: current.channelId });
        target.connection.close();
      }
    }
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    screenStream.current?.getTracks().forEach(track => track.stop());
    screenStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    for (const video of peerVideoRefs.current.values()) video.srcObject = null;
    peerVideoRefs.current.clear();
    setGroupCall(null);
    setSharing(false);
    setMediaError("");
  }

  async function toggleScreenShare() {
    const current = groupCallRef.current;
    if (!current) return;
    try {
      if (sharing) {
        const media = stream.current;
        const original = media?.getVideoTracks()[0];
        for (const target of current.peers.values()) {
          const sender = target.connection
            .getSenders()
            .find(s => s.track?.kind === "video");
          if (sender && original) await sender.replaceTrack(original);
        }
        screenStream.current?.getTracks().forEach(track => track.stop());
        screenStream.current = null;
        setSharing(false);
        return;
      }
      if (current.mode === "audio") {
        setMediaError(t("المشاركة تحتاج مكالمة مرئية.", "Le partage nécessite un appel vidéo."));
        return;
      }
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStream.current = display;
      const track = display.getVideoTracks()[0];
      for (const target of current.peers.values()) {
        const sender = target.connection.getSenders().find(s => s.track?.kind === "video");
        if (sender) await sender.replaceTrack(track);
      }
      if (localVideo.current) localVideo.current.srcObject = display;
      track.onended = () => void toggleScreenShare();
      setSharing(true);
    } catch {
      setMediaError(t("تعذر الوصول إلى الشاشة.", "Accès à l'écran impossible."));
    }
  }

  function toggleTrack(kind: "audio" | "video") {
    const track =
      kind === "audio"
        ? stream.current?.getAudioTracks()[0]
        : stream.current?.getVideoTracks()[0];
    if (track) track.enabled = !track.enabled;
  }

  // ---- Signaux entrants (appels 1:1 et groupés) ----
  useEffect(() => {
    if (!signals.data?.length || processing.current) return;
    processing.current = true;
    void (async () => {
      for (const row of signals.data) {
        if (row.signal.id <= afterId) continue;
        const data = (row.signal.payload || {}) as SignalPayload;
        const fromId = row.signal.senderId;
        try {
          if (data.group) {
            const active = groupCallRef.current;
            if (row.signal.kind === "invite" && !active)
              await acceptGroupCall(fromId, data.channelId || 0, data.mode || "audio");
            else if (row.signal.kind === "offer" && active)
              await consumeGroupOffer(fromId, data.sdp!, data.channelId || active.channelId);
            else if (row.signal.kind === "answer" && active) {
              const target = active.peers.get(fromId);
              if (target) {
                await target.connection.setRemoteDescription(new RTCSessionDescription(data.sdp!));
                setGroupCall({ ...active, peers: new Map(active.peers) });
              }
            } else if (row.signal.kind === "ice" && data.candidate && active) {
              const target = active.peers.get(fromId);
              if (target) {
                if (target.connection.remoteDescription)
                  await target.connection.addIceCandidate(data.candidate);
                else iceQueue.current.push(data.candidate);
              }
            } else if (["end", "decline"].includes(row.signal.kind) && active) {
              if (active.peers.has(fromId)) dropGroupPeer(fromId, false);
            }
          } else {
            const current = soloCallRef.current;
            if (row.signal.kind === "invite" && !current)
              setSoloCall({
                peerId: fromId,
                peerName: row.sender,
                mode: data.mode || "audio",
                status: "incoming",
              });
            else if (row.signal.kind === "offer")
              await consumeOffer(data.sdp!, fromId);
            else if (row.signal.kind === "answer" && peer.current) {
              await peer.current.setRemoteDescription(new RTCSessionDescription(data.sdp!));
              for (const candidate of iceQueue.current)
                await peer.current.addIceCandidate(candidate);
              iceQueue.current = [];
            } else if (row.signal.kind === "ice" && data.candidate) {
              if (peer.current?.remoteDescription)
                await peer.current.addIceCandidate(data.candidate);
              else iceQueue.current.push(data.candidate);
            } else if (["end", "decline"].includes(row.signal.kind))
              endSoloCall(false);
          }
        } catch {
          setMediaError(
            t("انقطع مسار إشارة المكالمة. أعد المحاولة.", "Signal d'appel interrompu. Réessayez.")
          );
        }
        setAfterId(row.signal.id);
      }
      processing.current = false;
    })();
  }, [signals.data, afterId]);

  // ---- Pièces jointes / vocal / mentions ----
  function readFile(file: File) {
    if (file.size > 2_000_000) {
      setMediaError(t("الملف يتجاوز 2 ميغابايت.", "Fichier supérieur à 2 Mo."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
        dataUrl: String(reader.result),
      });
      setMediaError("");
    };
    reader.readAsDataURL(file);
  }

  async function toggleRecording() {
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const active = new MediaRecorder(media);
      recorder.current = active;
      active.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      active.onstop = () => {
        media.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunks, { type: active.mimeType || "audio/webm" });
        if (!blob.size) return;
        const reader = new FileReader();
        reader.onload = () => {
          setAttachment({
            name: `vocal-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`,
            mime: blob.type,
            size: blob.size,
            dataUrl: String(reader.result),
          });
        };
        reader.readAsDataURL(blob);
      };
      active.start();
      setRecording(true);
    } catch {
      setMediaError(t("تعذر الوصول إلى الميكروفون.", "Accès au micro impossible."));
    }
  }

  function mentionCandidates() {
    if (!activeChannel) return contacts.data || [];
    const memberIds = new Set(activeChannel.members.map(m => m.userId));
    return (contacts.data || []).filter(c => memberIds.has(c.id));
  }

  function handleBodyChange(value: string) {
    setBody(value);
    const at = value.lastIndexOf("@");
    if (at >= 0 && (at === 0 || /\s/.test(value[at - 1]))) {
      const filter = value.slice(at + 1).split(/\s/)[0];
      if (!/\s/.test(value.slice(at + 1)) || filter) {
        setMentionFilter(filter);
        setMentionsOpen(true);
        return;
      }
    }
    setMentionsOpen(false);
  }

  function applyMention(name: string) {
    const at = body.lastIndexOf("@");
    const before = body.slice(0, at);
    const after = body.slice(at + 1).replace(/^[^\s]*/, "");
    setBody(`${before}@${name}${after}`);
    setMentionsOpen(false);
  }

  function collectMentions(text: string): number[] {
    const ids: number[] = [];
    for (const contact of contacts.data || []) {
      if (text.includes(`@${contact.name}`)) ids.push(contact.id);
    }
    return ids;
  }

  function submitMessage(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if ((!text && !attachment) || !channelId) return;
    sendMessage.mutate({
      channelId,
      body: text || (attachment ? attachment.name : ""),
      replyToId: replyTo?.id,
      mentions: collectMentions(text),
      attachment: attachment || undefined,
    });
  }

  // ---- Données dérivées ----
  const filteredChannels = useMemo(() => {
    const rows = channels.data || [];
    const needle = sidebarSearch.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      c =>
        c.name.toLowerCase().includes(needle) ||
        c.members.some(m => m.name.toLowerCase().includes(needle))
    );
  }, [channels.data, sidebarSearch]);

  const filteredMessages = useMemo(() => {
    const rows = messages.data || [];
    const needle = chatSearch.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      m =>
        m.body.toLowerCase().includes(needle) ||
        m.sender.toLowerCase().includes(needle) ||
        ((m.attachment as AttachmentMeta | null)?.name || "").toLowerCase().includes(needle)
    );
  }, [messages.data, chatSearch]);

  const pinnedMessages = useMemo(
    () => filteredMessages.filter(m => m.pinned),
    [filteredMessages]
  );

  const directPeer = useMemo(() => {
    if (!activeChannel || activeChannel.kind !== "direct") return null;
    const member = activeChannel.members.find(m => m.userId !== session.id);
    if (member)
      return { userId: member.userId, name: member.name, jobTitle: null as string | null };
    const contact = contacts.data?.find(c => c.id !== session.id);
    if (contact)
      return { userId: contact.id, name: contact.name, jobTitle: contact.jobTitle };
    return null;
  }, [activeChannel, contacts.data, session.id]);

  const displayedChannelName =
    activeChannel?.kind === "direct" && directPeer
      ? directPeer.name
      : (activeChannel?.name || "");

  const totalUnread = useMemo(
    () => (channels.data || []).reduce((sum, c) => sum + (c.unread || 0), 0),
    [channels.data]
  );

  useEffect(() => {
    document.title = totalUnread
      ? `(${totalUnread}) TORA CONNECT`
      : "TORA CONNECT";
  }, [totalUnread]);

  function openDirectWith(userId: number) {
    openDirect.mutate({ userId });
  }

  function renderAttachment(item: AttachmentMeta) {
    if (item.mime.startsWith("image/"))
      return (
        <a href={item.dataUrl} download={item.name} target="_blank" rel="noreferrer">
          <img className="chat-attachment-image" src={item.dataUrl} alt={item.name} />
        </a>
      );
    if (item.mime.startsWith("audio/"))
      return (
        <span className="chat-attachment-audio">
          <audio controls src={item.dataUrl} />
          <small>{item.name}</small>
        </span>
      );
    return (
      <a className="chat-attachment-file" href={item.dataUrl} download={item.name}>
        <FileText size={18} />
        <span>{item.name}</span>
        <small>{Math.round(item.size / 1024)} Ko</small>
      </a>
    );
  }

  function renderBody(text: string) {
    const names = (contacts.data || []).map(c => c.name).sort((a, b) => b.length - a.length);
    const parts: { text: string; mention: boolean }[] = [];
    let rest = text;
    while (rest.length) {
      const hit = names
        .map(name => ({ name, at: rest.indexOf(`@${name}`) }))
        .filter(h => h.at >= 0)
        .sort((a, b) => a.at - b.at)[0];
      if (!hit) {
        parts.push({ text: rest, mention: false });
        break;
      }
      if (hit.at > 0) parts.push({ text: rest.slice(0, hit.at), mention: false });
      parts.push({ text: `@${hit.name}`, mention: true });
      rest = rest.slice(hit.at + hit.name.length + 1);
    }
    return parts.map((part, index) =>
      part.mention ? (
        <mark key={index} className="chat-mention">
          {part.text}
        </mark>
      ) : (
        <span key={index}>{part.text}</span>
      )
    );
  }

  return (
    <div className="connect-hub">
      {/* ---------------- Barre réseaux sociaux (raccourcis externes réels) ---------------- */}
      <div className="social-bar">
        <span className="social-bar-label">
          {t("شبكاتنا الخارجية", "Nos réseaux externes")}
        </span>
        <div className="social-bar-links">
          {(socialLinks.data || [])
            .filter(link => link.enabled)
            .map(link => {
              const preset = SOCIAL_PRESETS[link.provider.toLowerCase()];
              const Icon = preset?.icon || Share2;
              return (
                <a
                  key={link.provider}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${preset?.[language === "ar" ? "ar" : "fr"] || link.provider} — ${t("رابط خارجي", "Lien externe")}`}
                  className="social-link"
                >
                  <Icon size={17} />
                </a>
              );
            })}
          {(socialLinks.data || []).filter(l => l.enabled).length === 0 && (
            <small className="social-bar-empty">
              {t("لا روابط خارجية بعد — يضبطها المالك من الإعدادات.", "Aucun lien externe — configurable par le owner.")}
            </small>
          )}
        </div>
        {(session.role === "owner" || session.role === "admin") && (
          <button className="icon-button" onClick={() => setShowSocialSettings(true)} title={t("إعدادات الروابط", "Paramètres des liens")}>
            <Pencil size={15} />
          </button>
        )}
      </div>

      <div className="connect-body">
        {/* ---------------- Barre latérale ---------------- */}
        <aside className="connect-sidebar">
          <div className="connect-sidebar-head">
            <div className="connect-search">
              <Search size={15} />
              <input
                value={sidebarSearch}
                onChange={e => setSidebarSearch(e.target.value)}
                placeholder={t("بحث عن مجموعة أو موظف…", "Rechercher un groupe, un employé…")}
              />
            </div>
            <div className="connect-sidebar-actions">
              <button className="primary-button small" onClick={() => setShowGroupForm(true)}>
                <Plus size={15} />
                {t("إنشاء مجموعة", "Créer un groupe")}
              </button>
              {isManager && (
                <button
                  className="secondary-button small"
                  onClick={() => setShowSuggestions(v => !v)}
                  title={t("اقتراحات المجموعات الذكية", "Suggestions de groupes intelligentes")}
                >
                  <Sparkles size={15} />
                  {(suggestedGroups.data || []).length > 0 && (
                    <span className="badge">{(suggestedGroups.data || []).length}</span>
                  )}
                </button>
              )}
              <button
                className="icon-button"
                onClick={() => {
                  if (!notify && typeof Notification !== "undefined") {
                    void Notification.requestPermission().then(permission => {
                      if (permission === "granted") setNotify(true);
                    });
                  } else setNotify(false);
                }}
                title={t("إشعارات المتصفح", "Notifications du navigateur")}
              >
                {notify ? <Bell size={16} /> : <BellOff size={16} />}
              </button>
            </div>
          </div>

          {showSuggestions && isManager && (
            <div className="suggest-panel">
              <header>
                <Sparkles size={15} />
                <strong>{t("مجموعات مقترحة تلقائياً", "Groupes suggérés automatiquement")}</strong>
              </header>
              <p className="muted">
                {t(
                  "حسب البنية التنظيمية الحالية. الإنشاء يتطلب موافقتك — لا تغييرات تلقائية.",
                  "Selon la structure organisationnelle. La création exige votre validation — aucun changement automatique."
                )}
              </p>
              {(suggestedGroups.data || []).length === 0 && (
                <p className="muted">{t("لا اقتراحات حالياً.", "Aucune suggestion pour le moment.")}</p>
              )}
              {(suggestedGroups.data || []).map(suggestion => (
                <div key={suggestion.domain} className="suggest-card">
                  <div className="suggest-card-head">
                    <strong>{suggestion.label}</strong>
                    <span className="badge">{suggestion.members.length}</span>
                  </div>
                  <div className="suggest-members">
                    {suggestion.members.slice(0, 6).map(member => (
                      <span key={member.id} className="chip">
                        {member.name}
                      </span>
                    ))}
                    {suggestion.members.length > 6 && (
                      <span className="chip muted">+{suggestion.members.length - 6}</span>
                    )}
                  </div>
                  <button
                    className="primary-button small"
                    disabled={createSuggestedGroup.isPending}
                    onClick={() => createSuggestedGroup.mutate({ domain: suggestion.domain })}
                  >
                    <Plus size={14} />
                    {t("إنشاء هذه المجموعة", "Créer ce groupe")}
                  </button>
                </div>
              ))}
              {createSuggestedGroup.error && (
                <div className="form-error">{createSuggestedGroup.error.message}</div>
              )}
            </div>
          )}

          <div className="connect-channel-list">
            {filteredChannels.map(channel => (
              <button
                key={channel.id}
                className={`connect-channel ${channel.id === channelId ? "active" : ""}`}
                onClick={() => {
                  setChannelId(channel.id);
                  setShowGroupInfo(false);
                  setChatSearch("");
                  setShowChatSearch(false);
                }}
              >
                <span className="connect-channel-icon">
                  {channel.kind === "direct" ? (
                    <Users size={16} />
                  ) : channel.icon ? (
                    <Hash size={16} />
                  ) : (
                    <Hash size={16} />
                  )}
                </span>
                <span className="connect-channel-main">
                  <span className="connect-channel-name">
                    {channel.kind === "direct"
                      ? channel.members.find(m => m.userId !== session.id)?.name ||
                        channel.name
                      : channel.name}
                  </span>
                  <small>
                    {channel.lastMessage
                      ? `${channel.lastMessage.sender}: ${channel.lastMessage.body.slice(0, 40)}`
                      : channel.description || channel.kind}
                  </small>
                </span>
                {channel.unread > 0 && <span className="unread-badge">{channel.unread}</span>}
              </button>
            ))}
            {filteredChannels.length === 0 && (
              <p className="muted sidebar-empty">
                {t("لا محادثات مطابقة.", "Aucune conversation correspondante.")}
              </p>
            )}
          </div>

          <div className="connect-contacts">
            <header>
              <Users size={15} />
              <strong>{t("الموظفون", "Collaborateurs")}</strong>
            </header>
            {(contacts.data || [])
              .filter(c => c.id !== session.id)
              .filter(c => !sidebarSearch || c.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
              .map(contact => (
                <button
                  key={contact.id}
                  className="connect-contact"
                  onClick={() => openDirectWith(contact.id)}
                >
                  <span className="avatar-dot" />
                  <span className="connect-contact-name">{contact.name}</span>
                  <small>{contact.jobTitle || contact.role}</small>
                </button>
              ))}
          </div>
        </aside>

        {/* ---------------- Zone de conversation ---------------- */}
        <main className="connect-main">
          {activeChannel ? (
            <>
              <header className="connect-chat-header">
                <div className="connect-chat-title">
                  <strong>{displayedChannelName}</strong>
                  {activeChannel.kind !== "direct" && (
                    <small>
                      {activeChannel.memberCount}{" "}
                      {t("عضو", "membre(s)")}
                      {activeChannel.description ? ` · ${activeChannel.description}` : ""}
                    </small>
                  )}
                  {activeChannel.kind === "direct" && directPeer && (
                    <small>{directPeer.jobTitle || ""}</small>
                  )}
                </div>
                <div className="connect-chat-actions">
                  {directPeer && (
                    <>
                      <button
                        className="icon-button"
                        title={t("مكالمة صوتية", "Appel audio")}
                        onClick={() => void startSoloCall(directPeer.userId, directPeer.name, "audio")}
                      >
                        <Phone size={17} />
                      </button>
                      <button
                        className="icon-button"
                        title={t("مكالمة مرئية", "Appel vidéo")}
                        onClick={() => void startSoloCall(directPeer.userId, directPeer.name, "video")}
                      >
                        <Video size={17} />
                      </button>
                    </>
                  )}
                  {activeChannel.kind !== "direct" && (
                    <>
                      <button
                        className="icon-button"
                        title={t("اجتماع صوتي جماعي", "Réunion audio de groupe")}
                        onClick={() => void startGroupCall(activeChannel, "audio")}
                      >
                        <Phone size={17} />
                      </button>
                      <button
                        className="icon-button"
                        title={t("اجتماع مرئي جماعي", "Visioconférence de groupe")}
                        onClick={() => void startGroupCall(activeChannel, "video")}
                      >
                        <Video size={17} />
                      </button>
                      <button
                        className={`icon-button ${showGroupInfo ? "active" : ""}`}
                        title={t("معلومات المجموعة", "Informations du groupe")}
                        onClick={() => setShowGroupInfo(v => !v)}
                      >
                        <Users size={17} />
                      </button>
                    </>
                  )}
                  <button
                    className={`icon-button ${showChatSearch ? "active" : ""}`}
                    title={t("بحث داخل المحادثة", "Rechercher dans la conversation")}
                    onClick={() => {
                      setShowChatSearch(v => !v);
                      setChatSearch("");
                    }}
                  >
                    <Search size={17} />
                  </button>
                </div>
              </header>

              {showChatSearch && (
                <div className="connect-chat-searchbar">
                  <Search size={14} />
                  <input
                    autoFocus
                    value={chatSearch}
                    onChange={e => setChatSearch(e.target.value)}
                    placeholder={t("ابحث في الرسائل…", "Rechercher dans les messages…")}
                  />
                  {chatSearch && (
                    <span className="badge">
                      {filteredMessages.length}/{messages.data?.length || 0}
                    </span>
                  )}
                </div>
              )}

              {pinnedMessages.length > 0 && !chatSearch && (
                <div className="pinned-strip">
                  <Pin size={13} />
                  {pinnedMessages.slice(-1).map(message => (
                    <button
                      key={message.id}
                      className="pinned-item"
                      onClick={() => {
                        document
                          .getElementById(`msg-${message.id}`)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                    >
                      <strong>{message.sender}:</strong> {message.body.slice(0, 80)}
                    </button>
                  ))}
                </div>
              )}

              <div className="connect-messages">
                {filteredMessages.map(message => {
                  const mine = message.senderId === session.id;
                  const attachmentMeta = message.attachment as AttachmentMeta | null;
                  const isDirect = activeChannel.kind === "direct";
                  const read = mine && isDirect && message.readBy.length > 0;
                  const readGroup = mine && !isDirect && message.readBy.length > 0;
                  return (
                    <div
                      key={message.id}
                      id={`msg-${message.id}`}
                      className={`chat-row ${mine ? "mine" : ""} ${message.pinned ? "pinned" : ""}`}
                    >
                      <div className="chat-bubble">
                        {!mine && activeChannel.kind !== "direct" && (
                          <small className="chat-sender">{message.sender}</small>
                        )}
                        {message.replyTo && (
                          <div className="chat-reply-quote">
                            <Reply size={12} />
                            <strong>{message.replyTo.sender}:</strong>{" "}
                            {message.replyTo.body.slice(0, 80)}
                          </div>
                        )}
                        {attachmentMeta && renderAttachment(attachmentMeta)}
                        {message.body && message.body !== attachmentMeta?.name && (
                          <p className="chat-text">{renderBody(message.body)}</p>
                        )}
                        <div className="chat-meta">
                          {message.pinned && <Pin size={11} />}
                          <small>{fmtTime(message.createdAt)}</small>
                          {mine && (
                            <span
                              className={`chat-ticks ${read || readGroup ? "read" : ""}`}
                              title={
                                read || readGroup
                                  ? t("مقروء", "Lu")
                                  : t("تم الإرسال", "Envoyé")
                              }
                            >
                              {read || readGroup ? <CheckCheck size={13} /> : <Check size={13} />}
                            </span>
                          )}
                          {!mine && !isDirect && message.readBy.includes(session.id) && null}
                          {canManageGroup && (
                            <button
                              className="icon-button tiny"
                              title={message.pinned ? t("إلغاء التثبيت", "Désépingler") : t("تثبيت", "Épingler")}
                              onClick={() => togglePin.mutate({ messageId: message.id })}
                            >
                              <Pin size={12} />
                            </button>
                          )}
                          <button
                            className="icon-button tiny"
                            title={t("رد", "Répondre")}
                            onClick={() => setReplyTo(message)}
                          >
                            <Reply size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredMessages.length === 0 && (
                  <p className="muted chat-empty">
                    {chatSearch
                      ? t("لا نتائج مطابقة للبحث.", "Aucun résultat pour cette recherche.")
                      : t("لا رسائل بعد — ابدأ المحادثة.", "Aucun message — commencez la conversation.")}
                  </p>
                )}
                <div ref={messageEnd} />
              </div>

              {mentionsOpen && (
                <div className="mention-picker">
                  {mentionCandidates()
                    .filter(c => !mentionFilter || c.name.toLowerCase().includes(mentionFilter.toLowerCase()))
                    .slice(0, 8)
                    .map(contact => (
                      <button
                        key={contact.id}
                        onClick={() => applyMention(contact.name)}
                      >
                        {contact.name}
                        <small>{contact.jobTitle}</small>
                      </button>
                    ))}
                </div>
              )}

              {replyTo && (
                <div className="reply-banner">
                  <Reply size={13} />
                  <span>
                    <strong>{replyTo.sender}:</strong> {replyTo.body.slice(0, 70)}
                  </span>
                  <button className="icon-button tiny" onClick={() => setReplyTo(null)}>
                    <X size={12} />
                  </button>
                </div>
              )}
              {attachment && (
                <div className="attachment-banner">
                  <Paperclip size={13} />
                  <span>{attachment.name}</span>
                  <small>{Math.round(attachment.size / 1024)} Ko</small>
                  <button className="icon-button tiny" onClick={() => setAttachment(null)}>
                    <X size={12} />
                  </button>
                </div>
              )}

              <form className="connect-composer" onSubmit={submitMessage}>
                <label className="icon-button" title={t("إرفاق ملف أو صورة", "Joindre un fichier / une image")}>
                  <Paperclip size={17} />
                  <input
                    type="file"
                    hidden
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) readFile(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={`icon-button ${recording ? "recording" : ""}`}
                  title={t("رسالة صوتية", "Message vocal")}
                  onClick={() => void toggleRecording()}
                >
                  {recording ? <MicOff size={17} /> : <Mic size={17} />}
                </button>
                <input
                  value={body}
                  onChange={e => handleBodyChange(e.target.value)}
                  placeholder={
                    recording
                      ? t("جارٍ التسجيل… اضغط مجدداً للإيقاف.", "Enregistrement… appuyez à nouveau pour arrêter.")
                      : t("اكتب رسالة… استخدم @ لإشعار عضو", "Écrivez un message… @ pour mentionner")
                  }
                />
                <button
                  className="primary-button"
                  disabled={sendMessage.isPending || (!body.trim() && !attachment)}
                >
                  <Send size={16} />
                  {t("إرسال", "Envoyer")}
                </button>
              </form>
              {sendMessage.error && <div className="form-error">{sendMessage.error.message}</div>}
              {mediaError && <div className="form-error">{mediaError}</div>}
            </>
          ) : (
            <div className="connect-placeholder">
              <Hash size={42} />
              <p>{t("اختر محادثة من القائمة لبدء التواصل.", "Choisissez une conversation pour commencer.")}</p>
            </div>
          )}
        </main>

        {/* ---------------- Panneau infos groupe ---------------- */}
        {showGroupInfo && activeChannel && activeChannel.kind !== "direct" && (
          <aside className="connect-group-info">
            <header>
              <strong>{activeChannel.name}</strong>
              <button className="icon-button" onClick={() => setShowGroupInfo(false)}>
                <X size={16} />
              </button>
            </header>
            {activeChannel.description && <p className="muted">{activeChannel.description}</p>}
            <div className="group-info-section">
              <strong>
                {t("الأعضاء", "Membres")} · {activeChannel.memberCount}
              </strong>
              {activeChannel.members.map(member => (
                <div key={member.userId} className="group-member-row">
                  <span className="avatar-dot" />
                  <span className="group-member-name">{member.name}</span>
                  {member.role === "admin" && <span className="badge admin">{t("مدير", "Admin")}</span>}
                  {member.userId === activeChannel.adminId && (
                    <span className="badge">{t("منشئ", "Créateur")}</span>
                  )}
                  <span className="group-member-actions">
                    {canManageGroup && member.userId !== session.id && (
                      <>
                        <button
                          className="icon-button tiny"
                          title={member.role === "admin" ? t("إلغاء الإشراف", "Retirer admin") : t("تعيين مشرف", "Nommer admin")}
                          onClick={() =>
                            setMemberRole.mutate({
                              id: activeChannel.id,
                              userId: member.userId,
                              role: member.role === "admin" ? "member" : "admin",
                            })
                          }
                        >
                          <Users size={12} />
                        </button>
                        <button
                          className="icon-button tiny danger"
                          title={t("إزالة من المجموعة", "Retirer du groupe")}
                          onClick={() => {
                            if (window.confirm(t(`إزالة ${member.name} من المجموعة؟`, `Retirer ${member.name} du groupe ?`)))
                              removeMember.mutate({ id: activeChannel.id, userId: member.userId });
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </span>
                </div>
              ))}
              {canManageGroup && (
                <div className="group-add-member">
                  <select
                    value={addMemberId}
                    onChange={e => setAddMemberId(Number(e.target.value))}
                  >
                    <option value={0}>{t("إضافة عضو…", "Ajouter un membre…")}</option>
                    {(contacts.data || [])
                      .filter(c => !activeChannel.members.some(m => m.userId === c.id))
                      .map(contact => (
                        <option key={contact.id} value={contact.id}>
                          {contact.name}
                        </option>
                      ))}
                  </select>
                  <button
                    className="secondary-button small"
                    disabled={!addMemberId || addMembers.isPending}
                    onClick={() => addMembers.mutate({ id: activeChannel.id, userIds: [addMemberId] })}
                  >
                    <Plus size={14} />
                    {t("إضافة", "Ajouter")}
                  </button>
                </div>
              )}
            </div>
            {canManageGroup && (
              <div className="group-info-actions">
                <button
                  className="secondary-button small"
                  onClick={() =>
                    setEditGroup({
                      name: activeChannel.name,
                      description: activeChannel.description || "",
                      icon: activeChannel.icon || "",
                    })
                  }
                >
                  <Pencil size={14} />
                  {t("تعديل المجموعة", "Modifier le groupe")}
                </button>
                <button
                  className="danger-button small"
                  onClick={() => {
                    if (window.confirm(t("أرشفة هذه المجموعة؟ يمكن استرجاعها لاحقاً.", "Archiver ce groupe ? Réversible.")))
                      archiveGroup.mutate({ id: activeChannel.id, archived: true });
                  }}
                >
                  <Archive size={14} />
                  {t("أرشفة", "Archiver")}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      <footer className="print-footer">{TORA_PRINT_CREDIT}</footer>

      {/* ---------------- Création de groupe ---------------- */}
      {showGroupForm && (
        <Modal title={t("إنشاء مجموعة", "Créer un groupe")} onClose={() => setShowGroupForm(false)}>
          <form
            className="modal-form"
            onSubmit={event => {
              event.preventDefault();
              createGroup.mutate({
                name: groupForm.name,
                description: groupForm.description || undefined,
                icon: groupForm.icon || undefined,
                memberIds: groupForm.memberIds,
                adminId: groupForm.adminId || undefined,
              });
            }}
          >
            <h3>{t("إنشاء مجموعة جديدة", "Créer un nouveau groupe")}</h3>
            <label className="field">
              <span>{t("اسم المجموعة", "Nom du groupe")}</span>
              <input
                required
                minLength={2}
                value={groupForm.name}
                onChange={e => setGroupForm({ ...groupForm, name: e.target.value })}
                autoFocus
              />
            </label>
            <label className="field">
              <span>{t("الوصف (اختياري)", "Description (optionnelle)")}</span>
              <input
                value={groupForm.description}
                onChange={e => setGroupForm({ ...groupForm, description: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("الأيقونة (اسم Lucide، اختياري)", "Icône (nom Lucide, optionnel)")}</span>
              <input
                value={groupForm.icon}
                placeholder="Users, Wrench, UtensilsCrossed…"
                onChange={e => setGroupForm({ ...groupForm, icon: e.target.value })}
              />
            </label>
            <div className="field">
              <span>{t("الأعضاء", "Membres")}</span>
              <div className="member-picker">
                {(contacts.data || [])
                  .filter(c => c.id !== session.id)
                  .map(contact => {
                    const checked = groupForm.memberIds.includes(contact.id);
                    return (
                      <label key={contact.id} className={`member-option ${checked ? "checked" : ""}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setGroupForm({
                              ...groupForm,
                              memberIds: checked
                                ? groupForm.memberIds.filter(id => id !== contact.id)
                                : [...groupForm.memberIds, contact.id],
                            })
                          }
                        />
                        <span>{contact.name}</span>
                        <small>{contact.jobTitle || contact.role}</small>
                      </label>
                    );
                  })}
              </div>
            </div>
            <label className="field">
              <span>{t("مشرف المجموعة (اختياري)", "Administrateur du groupe (optionnel)")}</span>
              <select
                value={groupForm.adminId}
                onChange={e => setGroupForm({ ...groupForm, adminId: Number(e.target.value) })}
              >
                <option value={0}>{t("أنا (المنشئ)", "Moi-même (créateur)")}</option>
                {[...groupForm.memberIds]
                  .map(id => (contacts.data || []).find(c => c.id === id))
                  .filter((c): c is NonNullable<typeof c> => !!c)
                  .map(contact => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name}
                    </option>
                  ))}
              </select>
            </label>
            {createGroup.error && <div className="form-error">{createGroup.error.message}</div>}
            <button className="primary-button" disabled={createGroup.isPending}>
              <Plus size={16} />
              {t("إنشاء المجموعة", "Créer le groupe")}
            </button>
          </form>
        </Modal>
      )}

      {/* ---------------- Modification de groupe ---------------- */}
      {editGroup && activeChannel && (
        <Modal title={t("تعديل المجموعة", "Modifier le groupe")} onClose={() => setEditGroup(null)}>
          <form
            className="modal-form"
            onSubmit={event => {
              event.preventDefault();
              updateGroup.mutate({
                id: activeChannel.id,
                name: editGroup.name,
                description: editGroup.description || null,
                icon: editGroup.icon || null,
              });
            }}
          >
            <h3>{t("تعديل المجموعة", "Modifier le groupe")}</h3>
            <label className="field">
              <span>{t("الاسم", "Nom")}</span>
              <input
                required
                minLength={2}
                value={editGroup.name}
                onChange={e => setEditGroup({ ...editGroup, name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("الوصف", "Description")}</span>
              <input
                value={editGroup.description}
                onChange={e => setEditGroup({ ...editGroup, description: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("الأيقونة", "Icône")}</span>
              <input
                value={editGroup.icon}
                onChange={e => setEditGroup({ ...editGroup, icon: e.target.value })}
              />
            </label>
            {updateGroup.error && <div className="form-error">{updateGroup.error.message}</div>}
            <button className="primary-button" disabled={updateGroup.isPending}>
              <Check size={16} />
              {t("حفظ", "Enregistrer")}
            </button>
          </form>
        </Modal>
      )}

      {/* ---------------- Paramètres des liens sociaux ---------------- */}
      {showSocialSettings && (
        <Modal title={t("الشبكات الخارجية", "Réseaux externes")} onClose={() => setShowSocialSettings(false)}>
          <div className="modal-form">
            <h3>{t("روابط الشبكات الخارجية", "Liens des réseaux externes")}</h3>
            <p className="muted">
              {t(
                "روابط خارجية تُفتح في نافذة جديدة — ليست تكاملاً تقنياً مع المنصات.",
                "Liens externes ouverts dans un nouvel onglet — pas d'intégration technique avec les plateformes."
              )}
            </p>
            {Object.entries(SOCIAL_PRESETS).map(([provider, preset]) => {
              const existing = (socialLinks.data || []).find(
                l => l.provider.toLowerCase() === provider
              );
              return (
                <SocialLinkEditor
                  key={provider}
                  provider={provider}
                  label={language === "ar" ? preset.ar : preset.fr}
                  initial={existing}
                  onSave={values =>
                    saveSocialLink.mutate({ provider, ...values })
                  }
                  pending={saveSocialLink.isPending}
                />
              );
            })}
            {saveSocialLink.error && <div className="form-error">{saveSocialLink.error.message}</div>}
          </div>
        </Modal>
      )}

      {/* ---------------- Appel 1:1 ---------------- */}
      {soloCall && (
        <div className="call-overlay">
          <div className="call-panel">
            <header>
              <div>
                <span className="live-dot" />
                <strong>{soloCall.peerName}</strong>
                <small>
                  {soloCall.status === "incoming"
                    ? t("مكالمة واردة", "Appel entrant")
                    : soloCall.status === "active"
                      ? t("متصل الآن", "Connecté")
                      : t("جارٍ إنشاء اتصال ند لند…", "Établissement du pair-à-pair…")}
                </small>
              </div>
              <button className="icon-button" onClick={() => endSoloCall()}>
                <X size={19} />
              </button>
            </header>
            <div className={`call-videos ${soloCall.mode === "audio" ? "audio-call" : ""}`}>
              <video ref={remoteVideo} autoPlay playsInline />
              <video ref={localVideo} autoPlay playsInline muted />
              {soloCall.mode === "audio" && (
                <div className="audio-call-visual">
                  <Mic size={38} />
                  <span>{soloCall.peerName}</span>
                  <small>PEER-TO-PEER AUDIO</small>
                </div>
              )}
            </div>
            {mediaError && <div className="form-error">{mediaError}</div>}
            <p className="call-note">
              {t(
                "لا يخزن الخادم الصوت أو الصورة. قد تتطلب بعض الشبكات خادم TURN خارجيًا.",
                "Le serveur ne stocke ni l'audio ni la vidéo. Certains réseaux peuvent nécessiter un serveur TURN externe."
              )}
            </p>
            <footer>
              {soloCall.status === "incoming" ? (
                <>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      signal(soloCall.peerId, "decline");
                      endSoloCall(false);
                    }}
                  >
                    <PhoneOff size={17} />
                    {t("رفض", "Refuser")}
                  </button>
                  <button className="primary-button" onClick={() => void acceptSoloCall()}>
                    <Phone size={17} />
                    {t("قبول المكالمة", "Accepter")}
                  </button>
                </>
              ) : (
                <>
                  <button className="secondary-button" onClick={() => toggleTrack("audio")}>
                    <Mic size={17} />
                    {t("كتم / تشغيل", "Muet / actif")}
                  </button>
                  {soloCall.mode === "video" && (
                    <button className="secondary-button" onClick={() => toggleTrack("video")}>
                      <VideoOff size={17} />
                      {t("الكاميرا", "Caméra")}
                    </button>
                  )}
                  <button className="danger-button" onClick={() => endSoloCall()}>
                    <PhoneOff size={17} />
                    {t("إنهاء", "Raccrocher")}
                  </button>
                </>
              )}
            </footer>
          </div>
        </div>
      )}

      {/* ---------------- Réunion de groupe ---------------- */}
      {groupCall && (
        <div className="call-overlay">
          <div className="call-panel group">
            <header>
              <div>
                <span className="live-dot" />
                <strong>{groupCall.channelName}</strong>
                <small>
                  {groupCall.peers.size + 1}{" "}
                  {t("مشارك", "participant(s)")} ·{" "}
                  {groupCall.mode === "video"
                    ? t("اجتماع مرئي", "Visioconférence")
                    : t("اجتماع صوتي", "Conférence audio")}
                </small>
              </div>
              <button className="icon-button" onClick={() => endGroupCall()}>
                <X size={19} />
              </button>
            </header>
            <div className="group-call-grid">
              <div className="group-call-tile local">
                <video ref={localVideo} autoPlay playsInline muted />
                <span className="tile-name">
                  {t("أنا", "Moi")} ({session.name})
                </span>
              </div>
              {[...groupCall.peers.values()].map(target => (
                <div key={target.userId} className="group-call-tile">
                  <video
                    ref={el => {
                      if (el) {
                        peerVideoRefs.current.set(target.userId, el);
                        if (target.stream) el.srcObject = target.stream;
                      } else peerVideoRefs.current.delete(target.userId);
                    }}
                    autoPlay
                    playsInline
                  />
                  <span className="tile-name">{target.name}</span>
                </div>
              ))}
              {groupCall.mode === "audio" && groupCall.peers.size === 0 && (
                <div className="audio-call-visual">
                  <Users size={38} />
                  <span>{t("في انتظار المشاركين…", "En attente des participants…")}</span>
                </div>
              )}
            </div>
            {mediaError && <div className="form-error">{mediaError}</div>}
            <p className="call-note">
              {t(
                "بنية نجمة عبر إشارات الخادم: كل مشارك يتصل مباشرة بالآخرين بنظير-لنظير. الصوت والصورة لا يمران عبر الخادم.",
                "Topologie en étoile via signalement : chaque participant se connecte en pair-à-pair. Audio et vidéo ne transitent pas par le serveur."
              )}
            </p>
            <footer>
              <button className="secondary-button" onClick={() => toggleTrack("audio")}>
                {stream.current?.getAudioTracks()[0]?.enabled === false ? <MicOff size={17} /> : <Mic size={17} />}
                {t("الميكروفون", "Micro")}
              </button>
              {groupCall.mode === "video" && (
                <>
                  <button className="secondary-button" onClick={() => toggleTrack("video")}>
                    {stream.current?.getVideoTracks()[0]?.enabled === false ? <VideoOff size={17} /> : <Video size={17} />}
                    {t("الكاميرا", "Caméra")}
                  </button>
                  <button
                    className={`secondary-button ${sharing ? "active" : ""}`}
                    onClick={() => void toggleScreenShare()}
                  >
                    <Share2 size={17} />
                    {sharing ? t("إيقاف المشاركة", "Arrêter le partage") : t("مشاركة الشاشة", "Partager l'écran")}
                  </button>
                </>
              )}
              <button className="danger-button" onClick={() => endGroupCall()}>
                <PhoneOff size={17} />
                {t("مغادرة الاجتماع", "Quitter la réunion")}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}

function SocialLinkEditor({
  provider,
  label,
  initial,
  onSave,
  pending,
}: {
  provider: string;
  label: string;
  initial?: { url: string; enabled: boolean; position: number } | undefined;
  onSave: (values: { url: string; enabled: boolean; position: number }) => void;
  pending: boolean;
}) {
  const { t } = usePreferences();
  const [url, setUrl] = useState(initial?.url || "");
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [position, setPosition] = useState(initial?.position ?? 0);
  return (
    <div className="social-editor-row">
      <div className="social-editor-head">
        <strong>{label}</strong>
        <label className="switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={e => setEnabled(e.target.checked)}
          />
          <span>{enabled ? t("مفعّل", "Actif") : t("معطّل", "Inactif")}</span>
        </label>
      </div>
      <div className="social-editor-inputs">
        <input
          type="url"
          value={url}
          placeholder={provider === "whatsapp" ? "https://wa.me/…" : `https://${provider}.com/…`}
          onChange={e => setUrl(e.target.value)}
        />
        <input
          type="number"
          min={0}
          max={99}
          value={position}
          title={t("الترتيب", "Position")}
          onChange={e => setPosition(Number(e.target.value))}
        />
        <button
          className="secondary-button small"
          disabled={pending || (enabled && !url.trim())}
          onClick={() => onSave({ url: url.trim(), enabled, position })}
        >
          <Check size={14} />
        </button>
      </div>
    </div>
  );
}
