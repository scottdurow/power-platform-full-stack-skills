using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;
using System;
using System.Collections.Generic;
using System.Linq;

namespace plugin
{
    /// <summary>
    /// Consolidated Custom API plugin for the JobSite solution.
    /// Registered on the unbound message: js_JobSiteAction.
    ///
    /// This is the SERVER-SIDE STATE MACHINE. Both the internal Code App and the
    /// public Power Pages portal call this Custom API instead of writing status
    /// columns directly, so the transition rules are enforced in ONE place that a
    /// client cannot bypass.
    ///
    /// Input : Action, RecordId, Reason, NewStatus (all String)
    /// Output: Success (Boolean), ErrorCode (String), ErrorMessage (String), OutputId (String)
    /// </summary>
    public class JobSiteActionPlugin : PluginBase
    {
        public JobSiteActionPlugin(string unsecureConfiguration, string secureConfiguration)
            : base(typeof(JobSiteActionPlugin))
        {
        }

        // ── Job Posting status option-set values ─────────────────────
        private const int PostingDraft = 86000000;
        private const int PostingReview = 86000001;
        private const int PostingApproved = 86000002;
        private const int PostingPublished = 86000003;
        private const int PostingClosed = 86000004;

        // ── Application status option-set values ─────────────────────
        private const int AppNew = 86000000;
        private const int AppUnderReview = 86000001;
        private const int AppShortlisted = 86000002;
        private const int AppRejected = 86000003;
        private const int AppOffered = 86000004;
        private const int AppHired = 86000005;

        // ── Transition tables: Action → (valid-from statuses, target status) ──
        public static readonly Dictionary<string, (int[] ValidFrom, int Target)> PostingTransitions =
            new Dictionary<string, (int[], int)>(StringComparer.OrdinalIgnoreCase)
            {
                ["SubmitForReview"] = (new[] { PostingDraft }, PostingReview),
                ["Approve"]         = (new[] { PostingReview }, PostingApproved),
                ["Reject"]          = (new[] { PostingReview }, PostingDraft),
                ["Publish"]         = (new[] { PostingApproved }, PostingPublished),
                ["Close"]           = (new[] { PostingPublished }, PostingClosed),
                ["Reopen"]          = (new[] { PostingClosed }, PostingDraft),
            };

        public static readonly Dictionary<string, (int[] ValidFrom, int Target)> AppStatusTransitions =
            new Dictionary<string, (int[], int)>(StringComparer.OrdinalIgnoreCase)
            {
                ["UnderReview"] = (new[] { AppNew }, AppUnderReview),
                ["Shortlisted"] = (new[] { AppUnderReview }, AppShortlisted),
                ["Rejected"]    = (new[] { AppUnderReview, AppShortlisted }, AppRejected),
                ["Offered"]     = (new[] { AppShortlisted }, AppOffered),
                ["Hired"]       = (new[] { AppOffered }, AppHired),
            };

        protected override void ExecuteDataversePlugin(ILocalPluginContext localPluginContext)
        {
            if (localPluginContext == null) throw new ArgumentNullException(nameof(localPluginContext));

            var context = localPluginContext.PluginExecutionContext;
            var service = localPluginContext.InitiatingUserService;

            var action = GetInputString(context, "Action");
            var recordId = GetInputString(context, "RecordId");
            var reason = GetInputString(context, "Reason");
            var newStatus = GetInputString(context, "NewStatus");

            localPluginContext.Trace($"JobSiteAction: Action={action}, RecordId={recordId}");

            if (string.IsNullOrWhiteSpace(action))
            {
                SetError(context, "INVALID", "Action parameter is required.");
                return;
            }

            if (string.IsNullOrWhiteSpace(recordId) || !Guid.TryParse(recordId, out var recordGuid))
            {
                SetError(context, "INVALID", "RecordId must be a valid GUID.");
                return;
            }

            if (PostingTransitions.ContainsKey(action))
            {
                HandlePostingAction(service, context, action, recordGuid, reason);
            }
            else if (string.Equals(action, "UpdateApplicationStatus", StringComparison.OrdinalIgnoreCase))
            {
                HandleUpdateApplicationStatus(service, context, recordGuid, newStatus, reason);
            }
            else
            {
                SetError(context, "INVALID", $"Unknown action: {action}");
            }
        }

        // ── Job Posting workflow ─────────────────────────────────────
        private static void HandlePostingAction(
            IOrganizationService service,
            IPluginExecutionContext context,
            string action,
            Guid postingId,
            string reason)
        {
            var (validFrom, target) = PostingTransitions[action];

            var posting = service.Retrieve("js_jobposting", postingId, new ColumnSet("js_publishingstatus"));
            var current = posting.GetAttributeValue<OptionSetValue>("js_publishingstatus")?.Value ?? -1;

            // Guard: reject any transition that is not legal from the current state.
            if (!validFrom.Contains(current))
            {
                SetError(context, "INVALID",
                    $"Cannot {action}: the posting is not in a valid state for this transition.");
                return;
            }

            var update = new Entity("js_jobposting", postingId)
            {
                ["js_publishingstatus"] = new OptionSetValue(target),
            };

            switch (action.ToLowerInvariant())
            {
                case "approve":
                    update["js_approvedon"] = DateTime.UtcNow;
                    break;
                case "reject":
                    update["js_rejectionreason"] = reason ?? string.Empty;
                    break;
                case "publish":
                    update["js_publishedon"] = DateTime.UtcNow;
                    break;
            }

            service.Update(update);
            SetSuccess(context, postingId);
        }

        // ── Application status workflow ──────────────────────────────
        private static void HandleUpdateApplicationStatus(
            IOrganizationService service,
            IPluginExecutionContext context,
            Guid applicationId,
            string newStatus,
            string reason)
        {
            if (string.IsNullOrWhiteSpace(newStatus) || !AppStatusTransitions.TryGetValue(newStatus, out var rule))
            {
                SetError(context, "INVALID", $"Unknown application status: {newStatus}");
                return;
            }

            var application = service.Retrieve("js_jobapplication", applicationId, new ColumnSet("js_applicationstatus"));
            var current = application.GetAttributeValue<OptionSetValue>("js_applicationstatus")?.Value ?? -1;

            if (!rule.ValidFrom.Contains(current))
            {
                SetError(context, "INVALID",
                    $"Cannot move the application to {newStatus} from its current status.");
                return;
            }

            var update = new Entity("js_jobapplication", applicationId)
            {
                ["js_applicationstatus"] = new OptionSetValue(rule.Target),
            };

            service.Update(update);
            SetSuccess(context, applicationId);
        }

        // ── Helpers ──────────────────────────────────────────────────
        private static string GetInputString(IPluginExecutionContext context, string key)
        {
            return context.InputParameters.TryGetValue(key, out var value) ? value as string : null;
        }

        private static void SetSuccess(IPluginExecutionContext context, Guid outputId)
        {
            context.OutputParameters["Success"] = true;
            context.OutputParameters["ErrorCode"] = string.Empty;
            context.OutputParameters["ErrorMessage"] = string.Empty;
            context.OutputParameters["OutputId"] = outputId.ToString();
        }

        private static void SetError(IPluginExecutionContext context, string code, string message)
        {
            context.OutputParameters["Success"] = false;
            context.OutputParameters["ErrorCode"] = code;
            context.OutputParameters["ErrorMessage"] = message;
            context.OutputParameters["OutputId"] = string.Empty;
        }
    }
}
