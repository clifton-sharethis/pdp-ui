import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

import Navbar from "@/components/Navbar";
import { API } from "@/lib/services/api";

export function ApiDocsPage() {
  const { data: spec, isLoading } = useQuery({
    queryKey: ["openapi-spec"],
    queryFn: () => API.getOpenApiSpec(),
  });

  return (
    <>
      <Helmet>
        <title>Predactiv Data Platform - API Documentation</title>
      </Helmet>
      <Navbar>
        <h2 className="text-h5 sb">API Documentation</h2>
      </Navbar>
      <div className="p-6">
        {isLoading && <div>Loading...</div>}
        {spec && <SwaggerUI spec={spec} />}
      </div>
    </>
  );
}
