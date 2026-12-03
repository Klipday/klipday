import { useEffect, useState } from 'react';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { UpdatePageSeo } from '@/lib/seo';
import { cn } from '@/lib/utils';
import { UseCurrentAccountQuery } from '@/features/authentication/hooks';
import { CampaignSubmissionsTab, SubmissionDialog } from '@/features/submission/components';
import { UseMyCampaignSubmissionQuery } from '@/features/submission/hooks';
import { AdminCampaignModerationPanel } from '@/features/admin/components';
import {
  CampaignDetailAbout,
  CampaignDetailBriefSections,
  CampaignDetailErrorState,
  CampaignDetailHeader,
  CampaignDetailRewardSidebar,
  CampaignDetailSkeleton,
  CampaignDetailTabs,
} from '../components';
import { UseCampaignQuery } from '../hooks';
import type { CampaignDetailPageProps } from '../types';
import { ResolveCampaignWizardStepPath } from '../utils';

/**
 * Campaign Detail Page Orchestrator.
 * Loads campaign details, verifies lifecycle status, redirects drafts/revisions back
 * to the step creation wizard for owning brands, and orchestrates the responsive 2-column detail layout.
 *
 * Adheres strictly to the single responsibility principle: composes components,
 * wires route parameters, and delegates UI implementation to dedicated subcomponents.
 *
 * @param props - Page properties containing optional class overrides.
 * @returns The rendered Campaign Detail view or redirect navigation.
 */
function CampaignDetailPage({ className }: CampaignDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'detail';

  const HandleTabChange = (newTab: string) => {
    const updatedParams = new URLSearchParams(searchParams);
    if (newTab === 'detail') {
      updatedParams.delete('tab');
    } else {
      updatedParams.set('tab', newTab);
    }
    setSearchParams(updatedParams, { replace: true });
  };

  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const { data: userProfile, isLoading: isProfileLoading } = UseCurrentAccountQuery();
  const { data: campaign, isLoading: isCampaignLoading, isError, error, refetch } = UseCampaignQuery(id);

  useEffect(() => {
    if (!campaign?.title) {
      return;
    }

    UpdatePageSeo({
      title: `${campaign.title} - Klipday`,
      description: `Detail kampanye ${campaign.title}, panduan brief, materi video sumber, dan pengajuan klip di Klipday.`,
      canonicalPath: location.pathname,
      noIndex: true,
    });
  }, [campaign?.title, location.pathname]);

  const isCreator = userProfile?.role === 'CREATOR';
  const { isLoading: isSubmissionLoading } = UseMyCampaignSubmissionQuery(isCreator && id ? id : undefined);

  const isPageLoading = isCampaignLoading || isProfileLoading || (isCreator && isSubmissionLoading);

  if (isPageLoading) {
    return <CampaignDetailSkeleton className={className} />;
  }

  if (isError || !campaign) {
    return (
      <CampaignDetailErrorState
        error={error}
        message={!campaign && !isPageLoading ? 'Kampanye tidak ditemukan.' : undefined}
        onRetry={() => void refetch()}
        className={className}
      />
    );
  }

  // Redirection guard: draft, revision, and awaiting payment campaigns must continue their creation wizard flow for owning brands
  if (
    userProfile?.role === 'BRAND' &&
    (campaign.campaignStatus === 'DRAFT' ||
      campaign.campaignStatus === 'REVISION' ||
      campaign.campaignStatus === 'AWAITING_PAYMENT')
  ) {
    const wizardStepPath = ResolveCampaignWizardStepPath(campaign);
    return <Navigate to={wizardStepPath} replace />;
  }

  // Guard for creator: non-active and non-finished campaigns cannot be accessed
  if (userProfile?.role === 'CREATOR' && campaign.campaignStatus !== 'ACTIVE' && campaign.campaignStatus !== 'FINISHED') {
    return <Navigate to="/creator-dashboard/creator-campaigns" replace />;
  }

  return (
    <div className={cn('w-full pb-12', className)}>
      {/* Hero Banner Header - Full Width with Backdrop and Gradient Fade */}
      <CampaignDetailHeader campaign={campaign} userRole={userProfile?.role} onOpenSubmitDialog={() => setIsSubmitDialogOpen(true)} />

      {/* Main Campaign Content Container spanning full available space */}
      <div className="w-full space-y-6 pt-2 sm:pt-4">
        {/* Permanent Rejection Notice for Owning Brand */}
        {userProfile?.role === 'BRAND' && campaign.campaignStatus === 'REJECTED' && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-destructive">
              Kampanye Ditolak Permanen oleh Admin
            </h3>
            <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
              {campaign.adminNote || 'Kampanye ini ditolak karena tidak memenuhi standar atau kebijakan platform Klipday.'}
            </p>
            {campaign.payments?.[0]?.paymentStatus === 'APPROVED' && (
              <p className="text-[11px] text-muted-foreground pt-1 border-t border-destructive/20">
                Dana anggaran kampanye ini telah dikembalikan (refund) secara otomatis ke Saldo Dompet Anda.
              </p>
            )}
          </div>
        )}

        {/* Admin Campaign Moderation Panel */}
        {userProfile?.role === 'ADMIN' && (
          <AdminCampaignModerationPanel
            campaign={campaign}
            onModerationSuccess={() => void refetch()}
          />
        )}

        {/* Dynamic Role-Aware Tabs */}
        <CampaignDetailTabs activeTab={activeTab} onTabChange={HandleTabChange} userRole={userProfile?.role} />

        {/* Active Tab View */}
        {activeTab === 'detail' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-1">
            {/* Main Left Column (7 cols on xl): About, Collapsible Brief & Materials Sections */}
            <div className="lg:col-span-6 xl:col-span-7 space-y-6 min-w-0">
              <CampaignDetailAbout description={campaign.description} />
              <CampaignDetailBriefSections brief={campaign.brief} materials={campaign.materials} />
            </div>

            {/* Sticky Right Sidebar (5 cols on xl): Budget burn, 2x2 rate grid, schedule */}
            <div className="lg:col-span-6 xl:col-span-5 min-w-0">
              <CampaignDetailRewardSidebar campaign={campaign} userRole={userProfile?.role} />
            </div>
          </div>
        ) : (
          <CampaignSubmissionsTab
            userRole={userProfile?.role}
            activeTab={activeTab}
            campaignId={campaign.id}
            onOpenSubmitDialog={() => setIsSubmitDialogOpen(true)}
          />
        )}
      </div>

      {/* Modern 2-Column Submission Modal Dialog */}
      {isCreator && <SubmissionDialog campaign={campaign} open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen} />}
    </div>
  );
}

export default CampaignDetailPage;
