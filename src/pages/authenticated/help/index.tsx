import { Helmet } from "react-helmet-async";
import { Link } from "react-router";

const GuidePage = () => {
  return (
    <div>
      <Helmet>
        <title>Predactiv Data Platform - Help & Documentation</title>
        <meta
          name="description"
          content="Get started with Predactiv Data Platform. Learn how to create audiences, customize insights, and manage your organization."
        />
      </Helmet>
      <h1>Getting Started</h1>
      <hr />

      <h2>
        1. <strong>Create New Audience</strong>
      </h2>
      <p>To create a new audience:</p>
      <ol>
        <li>
          Click on the <strong>Create Audience</strong> button from left
          Nagivation
        </li>
        <li>
          In <strong>Ai Assistant</strong> tab, enter desired prompt to generate
          Audience Definition and Insights{" "}
        </li>
        <li>View and customize Insights</li>
      </ol>

      <h2>
        2. <strong>Customize Insights</strong>
      </h2>
      <p>Customize your insights, charts, and graphs to fit your needs:</p>
      <ol>
        <li>
          Use the <strong>Show index</strong> dropdown to change between
          different metrics (e.g., <strong>Show percentage</strong>,{" "}
          <strong>Show total</strong>).
        </li>
        <li>
          Click <strong>Show data</strong> to apply filters by selecting the
          data items you want to include. Click <strong>Show graph</strong> to
          view the updated visualization.
        </li>
        <li>
          Export graphs as PNG images using the{" "}
          <strong>download image icon</strong>, or download data as CSV using
          the <strong>download data icon</strong>.
        </li>
        <li>
          For additional customization options,{" "}
          <Link to="/help/audiences/customize-insights">learn more...</Link>
        </li>
      </ol>

      <h2>
        3. <strong>Add New User</strong>
      </h2>
      <p>If you are an admin, you can invite new users to your organization.</p>
      <ol>
        <li>
          From the left navigation, go to <strong>Settings</strong> -&gt;{" "}
          <strong>Organizations</strong>.
        </li>
        <li>
          In the top-right corner, click <strong>Invite Member</strong>.
        </li>
        <li>
          Enter the user&apos;s email and assign them a <strong>Role</strong>{" "}
          (either <strong>Admin</strong> or <strong>Member</strong>).
        </li>
        <li>
          Click the <strong>Send Invitation</strong> button. The user will
          receive an email with registration instructions.
        </li>
      </ol>

      <h2>
        4. <strong>Audience Delivery</strong>
      </h2>
      <p>
        Deliver your audience insights to various partner platforms like
        TradeDesk and LiveRamp.
      </p>
      <div>
        <strong>Note:</strong> This is a <strong>premium feature</strong>. If
        you don&apos;t have access, contact Predactiv sales team.
      </div>
      <ol>
        <li>
          Open an existing conversation from the <strong>Recent</strong> or{" "}
          <strong>All Conversations</strong> list.
        </li>
        <li>
          Click the <strong>Audience Delivery</strong> tab.
        </li>
        <li>
          Enter an <strong>Audience Name</strong> and add <strong>Tags</strong>.
        </li>
        <li>
          Select a <strong>Destination</strong> from the dropdown and provide
          any required information (e.g., destination partner ID).
        </li>
        <li>
          Click <strong>Submit</strong> to approve the audience delivery.
        </li>
        <li>
          Once processed, the delivery status will change to{" "}
          <strong>Processed</strong>. To cancel delivery, click the{" "}
          <strong>Archive</strong> button.
        </li>
      </ol>

      <h2>
        5. <strong>Export as PPTX</strong>
      </h2>
      <p>
        Download insights as a PowerPoint or Google Slides-compatible
        presentation:
      </p>
      <div>
        <strong>Note:</strong> This is a <strong>premium feature</strong>. If
        you don&apos;t have access, contact Predactiv sales team.
      </div>
      <ol>
        <li>
          To export the entire <strong>Custom Insights</strong>, click the{" "}
          <strong>Export to PPTX</strong> button located in the top-right
          corner.
        </li>
      </ol>

      <hr />

      <p>
        You&apos;re now ready to get started! If you need further assistance,
        feel free to reach out to our support or sales team.
      </p>
    </div>
  );
};

export default GuidePage;
