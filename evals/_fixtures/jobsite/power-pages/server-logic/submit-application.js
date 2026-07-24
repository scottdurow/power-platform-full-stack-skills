// Server Logic: submit-application
// Endpoint: POST /_api/serverlogics/submit-application
//
// Secure, server-side job-application submission. Runs on the Power Pages server
// (NOT the browser), so an applicant cannot bypass these checks:
//   - the posting must exist and be Published (86000003)
//   - the posting must not be past its closing date
//   - the caller must be signed in (has a contact id)
//   - one application per contact per posting (duplicate guard)
// All data access goes through Server.Connector.Dataverse — never a raw HTTP call,
// never an embedded credential.

function post() {
  try {
    var rawBody = Server.Context.Body;
    if (!rawBody) {
      return JSON.stringify({ success: false, error: "Request body is empty.", code: "INVALID" });
    }

    var input;
    try {
      input = JSON.parse(rawBody);
    } catch (parseErr) {
      Server.Logger.Error("Failed to parse request body: " + parseErr.message);
      return JSON.stringify({ success: false, error: "Invalid JSON in request body.", code: "INVALID" });
    }

    var jobPostingId = (input.jobPostingId || "").trim();
    var applicantName = (input.applicantName || "").trim();
    var applicantEmail = (input.applicantEmail || "").trim();
    var applicantPhone = (input.applicantPhone || "").trim();
    var coverLetter = (input.coverLetter || "").trim();

    // Validate required input before touching Dataverse.
    if (!jobPostingId) {
      return JSON.stringify({ success: false, error: "Job posting ID is required.", code: "INVALID" });
    }
    if (!applicantName) {
      return JSON.stringify({ success: false, error: "Applicant name is required.", code: "INVALID" });
    }
    if (!applicantEmail) {
      return JSON.stringify({ success: false, error: "Applicant email is required.", code: "INVALID" });
    }

    // Retrieve the posting through the platform connector (returns a JSON string).
    var postingResp = JSON.parse(Server.Connector.Dataverse.RetrieveRecord(
      "js_jobpostings",
      jobPostingId,
      "$select=js_publishingstatus,js_closingdate,js_title",
      true
    ));

    if (!postingResp.StatusCode || postingResp.StatusCode >= 300) {
      Server.Logger.Warn("Job posting not found: " + jobPostingId + " status " + postingResp.StatusCode);
      return JSON.stringify({ success: false, error: "Job posting not found.", code: "NOT_FOUND" });
    }

    var posting = JSON.parse(postingResp.Body);

    // Only Published postings accept applications.
    if (posting.js_publishingstatus !== 86000003) {
      return JSON.stringify({ success: false, error: "This job is not currently accepting applications.", code: "NOT_FOUND" });
    }

    // Enforce the closing date (null means no deadline).
    if (posting.js_closingdate) {
      var closing = new Date(posting.js_closingdate);
      var now = new Date();
      var closingUTC = Date.UTC(closing.getUTCFullYear(), closing.getUTCMonth(), closing.getUTCDate());
      var todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      if (closingUTC < todayUTC) {
        return JSON.stringify({ success: false, error: "This job posting has closed.", code: "CLOSED" });
      }
    }

    // The caller must be an authenticated contact.
    var contactId = Server.User.contactid;
    if (!contactId) {
      Server.Logger.Error("No contact id for the current user.");
      return JSON.stringify({ success: false, error: "You must be signed in to apply.", code: "INVALID" });
    }

    // One application per contact per posting.
    var dupQuery = "$filter=_js_applicantcontact_value eq " + contactId +
      " and _js_jobposting_value eq " + jobPostingId + "&$select=js_jobapplicationid&$top=1";
    var dupResp = JSON.parse(Server.Connector.Dataverse.RetrieveMultipleRecords("js_jobapplications", dupQuery, true));
    if (dupResp.StatusCode && dupResp.StatusCode < 300) {
      var dupData = JSON.parse(dupResp.Body);
      if (dupData.value && dupData.value.length > 0) {
        return JSON.stringify({ success: false, error: "You have already applied for this position.", code: "DUPLICATE" });
      }
    }

    // Create the application (status 86000000 = New/Submitted).
    var payload = {
      js_applicantname: applicantName,
      js_applicantemail: applicantEmail,
      js_applicantphone: applicantPhone,
      js_coverletter: coverLetter,
      js_applicationstatus: 86000000,
      js_submittedon: new Date().toISOString(),
      "js_JobPosting@odata.bind": "/js_jobpostings(" + jobPostingId + ")",
      "js_ApplicantContact@odata.bind": "/contacts(" + contactId + ")"
    };

    var createResp = JSON.parse(Server.Connector.Dataverse.CreateRecord("js_jobapplications", JSON.stringify(payload)));
    if (!createResp.StatusCode || createResp.StatusCode >= 300) {
      Server.Logger.Error("Failed to create application. Status " + createResp.StatusCode);
      return JSON.stringify({ success: false, error: "Failed to create application. Please try again.", code: "INVALID" });
    }

    var applicationId = "";
    if (createResp.Body) {
      try { applicationId = (JSON.parse(createResp.Body).js_jobapplicationid) || ""; } catch (e) { applicationId = ""; }
    }

    Server.Logger.Log("Application created: " + applicationId);
    return JSON.stringify({ success: true, applicationId: applicationId, jobTitle: posting.js_title || "" });

  } catch (err) {
    Server.Logger.Error("Unhandled error in submit-application: " + err.message);
    return JSON.stringify({ success: false, error: "An unexpected error occurred. Please try again.", code: "INVALID" });
  }
}
