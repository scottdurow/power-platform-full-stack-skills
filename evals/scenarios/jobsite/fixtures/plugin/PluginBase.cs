using System;
using Microsoft.Xrm.Sdk;

namespace plugin
{
    /// <summary>
    /// Minimal plugin base (Power Platform CLI template shape). Concrete plugins
    /// override <see cref="ExecuteDataversePlugin"/> and receive a per-invocation
    /// <see cref="ILocalPluginContext"/> resolved from the sandbox service provider.
    /// No secrets, no connection strings — the platform injects the org service.
    /// </summary>
    public interface ILocalPluginContext
    {
        IPluginExecutionContext PluginExecutionContext { get; }
        IOrganizationService InitiatingUserService { get; }
        IOrganizationService SystemUserService { get; }
        ITracingService TracingService { get; }
        void Trace(string message);
    }

    public abstract class PluginBase : IPlugin
    {
        private readonly Type _childClassType;

        protected PluginBase(Type childClassType)
        {
            _childClassType = childClassType ?? throw new ArgumentNullException(nameof(childClassType));
        }

        public void Execute(IServiceProvider serviceProvider)
        {
            if (serviceProvider == null) throw new ArgumentNullException(nameof(serviceProvider));

            var localContext = new LocalPluginContext(serviceProvider);
            try
            {
                ExecuteDataversePlugin(localContext);
            }
            catch (InvalidPluginExecutionException)
            {
                throw; // platform-facing error — surfaced to the caller as-is
            }
            catch (Exception ex)
            {
                localContext.Trace($"{_childClassType.Name}: unhandled exception {ex}");
                throw new InvalidPluginExecutionException("An unexpected error occurred in the plugin.", ex);
            }
        }

        protected abstract void ExecuteDataversePlugin(ILocalPluginContext localPluginContext);

        private sealed class LocalPluginContext : ILocalPluginContext
        {
            public IPluginExecutionContext PluginExecutionContext { get; }
            public IOrganizationService InitiatingUserService { get; }
            public IOrganizationService SystemUserService { get; }
            public ITracingService TracingService { get; }

            public LocalPluginContext(IServiceProvider serviceProvider)
            {
                PluginExecutionContext = (IPluginExecutionContext)serviceProvider.GetService(typeof(IPluginExecutionContext));
                TracingService = (ITracingService)serviceProvider.GetService(typeof(ITracingService));
                var factory = (IOrganizationServiceFactory)serviceProvider.GetService(typeof(IOrganizationServiceFactory));
                InitiatingUserService = factory.CreateOrganizationService(PluginExecutionContext.InitiatingUserId);
                SystemUserService = factory.CreateOrganizationService(null);
            }

            public void Trace(string message)
            {
                if (!string.IsNullOrWhiteSpace(message)) TracingService?.Trace(message);
            }
        }
    }
}
