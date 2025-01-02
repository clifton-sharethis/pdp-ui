import Image from "next/image";
import CheckIcon from "./CheckIcon";
import robotGlasses from "@/public/robot-glasses.svg";

const AdvantagesOfJoining = () => {
  return (
    <div className="border-4 px-10 py-12 border-royal-dark-200 rounded-[32px] bg-white relative mx-auto">
      <h3 className="text-center text-h4 sb text-neutral-200 mb-8">
        Advantages of joining
      </h3>
      <ul className="space-y-6">
        <li className="relative text-p text-neutral-200 leading-[1.5]">
          <div className="text-mint">
            <CheckIcon className="absolute top-0 left-0 -translate-x-[calc(100%+1rem)] z-10" />
          </div>
          Insights that will change
          <br /> your mind
        </li>
        <li className="relative text-p text-neutral-200 leading-[1.5]">
          <div className="text-yellow">
            <CheckIcon className="absolute top-0 left-0 -translate-x-[calc(100%+1rem)] z-10" />
          </div>
          Build your Audiences according
          <br /> to your needs
        </li>
        <li className="relative text-p text-neutral-200 leading-[1.5]">
          <div className="text-pink-100">
            <CheckIcon className="absolute top-0 left-0 -translate-x-[calc(100%+1rem)] z-10" />
          </div>
          Save audiences and
          <br /> create libraries
        </li>
        <li className="relative text-p text-neutral-200 leading-[1.5]">
          <div className="text-royal-light">
            <CheckIcon className="absolute top-0 left-0 -translate-x-[calc(100%+1rem)] z-10" />
          </div>
          Get updated insights and
          <br /> know your competitors
        </li>
      </ul>
    </div>
  );
};
export default AdvantagesOfJoining;
