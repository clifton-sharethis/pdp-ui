// This file is auto-generated. Do not edit it manually.
import { type Routes } from "./types";

export const helpRoutes: Routes = [
  {
    "label": "Audiences",
    "routes": [
      {
        "path": "/help/audiences/create-new-audience",
        "label": "Create New Audience"
      },
      {
        "path": "/help/audiences/custom-insights-tab",
        "label": "Custom Insights Tab"
      },
      {
        "path": "/help/audiences/customize-insights",
        "label": "Customize Insights"
      },
      {
        "path": "/help/audiences/edit-existing-audience",
        "label": "Edit Existing Audience"
      },
      {
        "path": "/help/audiences/switch-data-source",
        "label": "Switch Data Source"
      }
    ]
  },
  {
    "label": "Delivery",
    "routes": [
      {
        "path": "/help/delivery/create-audience-delivery",
        "label": "Create Audience Delivery"
      },
      {
        "path": "/help/delivery/delivery-destinations",
        "label": "Delivery Destinations"
      },
      {
        "path": "/help/delivery/track-delivery-statuses",
        "label": "Track Delivery Statuses"
      }
    ]
  },
  {
    "label": "User Management",
    "routes": [
      {
        "path": "/help/user-management/add-new-user",
        "label": "Add New User"
      },
      {
        "path": "/help/user-management/change-password",
        "label": "Change Password"
      },
      {
        "path": "/help/user-management/update-user-profile",
        "label": "Update User Profile"
      }
    ]
  }
];

export function getRoutes(): Routes {
  return helpRoutes;
}
