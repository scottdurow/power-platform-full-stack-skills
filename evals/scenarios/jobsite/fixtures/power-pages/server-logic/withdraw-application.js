// Server Logic: withdraw-application
// Endpoint: POST /_api/serverlogics/withdraw-application
//
// Lets a signed-in applicant withdraw THEIR OWN application. Ownership is checked
// server-side against Server.User.contactid so one applicant can never withdraw
// another applicant's record. Status transitions still flow through the Custom API
// state machine, so this handler asks the platform to run js_JobSiteAction rather
// than writing the status column directly.

function post() {
  try {
    var input;
    try {
      input = JSON.parse(Server.Context.Body || "{}");
    } catch (parseErr) {
      Server.Logger.Error("withdraw-application: bad body — " + parseErr.message);
      return JSON.stringify({ success: false, error: "Invalid JSON in request body.", code: "INVALID" });
    }

    var applicationId = (input.applicationId || "").trim();
    if (!applicationId) {
      return JSON.stringify({ success: false, error: "Application ID is required.", code: "INVALID" });
    }

    var contactId = Server.User.contactid;
    if (!contactId) {
      return JSON.stringify({ success: false, error: "You must be signed in to withdraw an application.", code: "INVALID" });
    }

    // Verify the application belongs to the caller before doing anything.
    var appResp = JSON.parse(Server.Connector.Dataverse.RetrieveRecord(
      "js_jobapplications",
      applicationId,
      "$select=js_applicationstatus,_js_applicantcontact_value",
      true
    ));

    if (!appResp.StatusCode || appResp.StatusCode >= 300) {
      return JSON.stringify({ success: false, error: "Application not found.", code: "NOT_FOUND" });
    }

    var application = JSON.parse(appResp.Body);
    if (String(application["_js_applicantcontact_value"]) !== String(contactId)) {
      Server.Logger.Warn("withdraw-application: contact " + contactId + " tried to withdraw a foreign application.");
      return JSON.stringify({ success: false, error: "You can only withdraw your own application.", code: "FORBIDDEN" });
    }

    // Delegate the status change to the Custom API state machine.
    var actionPayload = {
      Action: "UpdateApplicationStatus",
      RecordId: applicationId,
      NewStatus: "Withdrawn"
    };
    var actionResp = JSON.parse(Server.Connector.Dataverse.ExecuteAction("js_JobSiteAction", JSON.stringify(actionPayload)));
    if (!actionResp.StatusCode || actionResp.StatusCode >= 300) {
      Server.Logger.Error("withdraw-application: state machine rejected the transition. Status " + actionResp.StatusCode);
      return JSON.stringify({ success: false, error: "This application cannot be withdrawn in its current state.", code: "INVALID" });
    }

    Server.Logger.Log("Application withdrawn: " + applicationId);
    return JSON.stringify({ success: true, applicationId: applicationId });

  } catch (err) {
    Server.Logger.Error("Unhandled error in withdraw-application: " + err.message);
    return JSON.stringify({ success: false, error: "An unexpected error occurred. Please try again.", code: "INVALID" });
  }
}
