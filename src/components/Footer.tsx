import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className={`text-white w-full`}>
      <div className="bg-royal flex flex-col items-center py-10">
        <div className="container mx-auto text-center font-normal text-sm leading-[1]">
          <p>Predactiv &#8482; Data Platform © {new Date().getFullYear()}</p>
          <br />
        </div>
        <div className="flex items-center text-[10px] gap-4">
          <a
            href="https://www.predactiv.com/privacy"
            className="text-gray-400"
            target="_blank"
          >
            Privacy Policy
          </a>
          <Link to="/changelog" className="text-gray-400">
            Changelog
          </Link>
        </div>
      </div>
    </footer>
  );
}
