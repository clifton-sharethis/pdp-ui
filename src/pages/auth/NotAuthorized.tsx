export const NotAuthorized = () => {
  return (
    <div className="grid place-items-center flex-1">
      <div className="max-w-md mx-auto space-y-6 pt-24">
        <h1 className="text-h3 sb text-gray-900 mb-4 text-center">
          You're Not Authorized to Access Predactiv Data Platform
        </h1>
        <p className="text-p text-center">
          If you're interested in trying out Predactiv, please{" "}
          <a
            href="https://predactiv.com/contact-us/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-royal hover:underline font-semibold"
          >
            contact us
          </a>
          . Our team will be happy to assist you.
        </p>
      </div>
    </div>
  );
};