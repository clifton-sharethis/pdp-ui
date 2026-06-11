import { Dices, SendHorizonal } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { twMerge } from "tailwind-merge";

import IconButton from "@/components/IconButton";
import InterestsIcon from "@/components/InterestsIcon";
import PopularityIcon from "@/components/PopularityIcon";
import TopBrandsIcon from "@/components/TopBrandsIcon";
import TopDomainsIcon from "@/components/TopDomainsIcon";
import { Conversation } from "@/models/Conversation";

import { useReplyMessage } from "./ConversationPrompt";

interface ConversationInitialStateProps {
  className?: string;
  conversation: Conversation;
}

const RANDOM_ITEMS = [
  "energy drinks",
  "sports",
  "music",
  "woodworking",
  "gardening",
  "cooking",
  "fashion",
  "travel",
];

const DynamicDescription = ({
  part1,
  part2,
  randomItem,
}: {
  part1: string;
  part2: string;
  randomItem: string;
}) => {
  return (
    <p className="text-p">
      {part1}
      <span className="inline-flex gap-1 text-p sb text-royal-100 ">
        {randomItem}
      </span>
      {part2}
    </p>
  );
};

const ITEMS = [
  {
    icon: PopularityIcon,
    title: "Popularity & Trends",
    part1: "Popularity of ",
    part2: " in United States",
  },
  {
    icon: InterestsIcon,
    title: "Interests",
    part1: "Interests of people engaging in ",
    part2: " in United States",
  },
  {
    icon: TopDomainsIcon,
    title: "Top Domains",
    part1: "Top domains associated with ",
    part2: " in United States",
  },
  {
    icon: TopBrandsIcon,
    title: "Top Brands",
    part1: "Top brands associated with ",
    part2: " in United States",
  },
];

const ConversationInitialState: React.FC<ConversationInitialStateProps> = ({
  className,
  conversation,
}) => {
  const [randomItem, setRandomItem] = useState("energy drinks");
  const location = useLocation();
  const { onReply } = useReplyMessage(conversation);

  useEffect(() => {
    const msg = (location.state as { initialMessage?: string } | null)?.initialMessage;
    if (msg) onReply(msg);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRandomize = () => {
    setRandomItem(
      RANDOM_ITEMS[Math.floor(Math.random() * RANDOM_ITEMS.length)]
    );
  };

  return (
    <div className="grid w-full h-full place-items-center overflow-auto">
      <div
        className={twMerge(
          "max-w-4xl w-full mx-auto pt-4 sm:pt-8 px-4",
          className
        )}
      >
        <h1 className="text-h3 sm:text-h2 font-semibold mb-6 sm:mb-12 text-center">
          How can I help you today?
        </h1>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-2">
          {ITEMS.map((item) => (
            <div
              key={item.title}
              className="bg-neutral-600 border border-neutral-400 rounded-lg p-4 pb-8 text-left relative group overflow-hidden"
            >
              <div className="flex gap-2 items-center mb-4">
                <item.icon className="shrink-0 grow-0" />
                <h2 className="text-p sb">{item.title}</h2>
              </div>
              <DynamicDescription
                part1={item.part1}
                part2={item.part2}
                randomItem={randomItem}
              />
              <div className="flex gap-2 absolute scale-75 translate-y-full opacity-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 bottom-2 right-2 transition-all">
                <IconButton onClick={handleRandomize} className="p-1">
                  <Dices size={20} />
                </IconButton>
                <IconButton
                  className="p-1"
                  onClick={() =>
                    onReply(`${item.part1} ${randomItem} ${item.part2}`)
                  }
                >
                  <SendHorizonal size={20} />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ConversationInitialState;
