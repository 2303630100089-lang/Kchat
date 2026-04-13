import { VoiceChat } from "@/components/ui/chat-bubble";

const mockUsers = [
  {
    id: "user-1",
    name: "Oguz",
    avatarUrl: "https://i.pravatar.cc/150?u=a042581f4e29026024d",
    isSpeaking: true,
  },
  {
    id: "user-2",
    name: "Ashish",
    avatarUrl: "https://i.pravatar.cc/150?u=a042581f4e29026704d",
  },
  {
    id: "user-3",
    name: "Mariana",
    avatarUrl: "https://i.pravatar.cc/150?u=a04258114e29026702d",
  },
  {
    id: "user-4",
    name: "MDS",
    avatarUrl: "https://i.pravatar.cc/150?u=a048581f4e29026701d",
  },
  {
    id: "user-5",
    name: "Ana",
    avatarUrl: "https://i.pravatar.cc/150?u=a092581f4e29026705d",
  },
  {
    id: "user-6",
    name: "Natko",
    avatarUrl: "https://i.pravatar.cc/150?u=b042581f4e29026706d",
    isSpeaking: true,
  },
  {
    id: "user-7",
    name: "Afshin",
    avatarUrl: "https://i.pravatar.cc/150?u=c042581f4e29026707d",
  },
  {
    id: "user-8",
    name: "Jane",
    avatarUrl: "https://i.pravatar.cc/150?u=d042581f4e29026708e",
  },
];

const VoiceChatDemo = () => {
  const handleJoinChat = () => {
    console.log("Attempting to join the voice chat...");
    alert("Joining voice chat!");
  };

  return (
    <div className="flex h-[200px] items-start justify-center rounded-lg bg-background p-8">
      <VoiceChat users={mockUsers} onJoin={handleJoinChat} />
    </div>
  );
};

export default VoiceChatDemo;
