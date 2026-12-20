import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CampaignFormStep4, CampaignFormStep4PerVideo } from '../../components';
import { UseCampaignWizardContext } from '../../hooks';

/**
 * Step 4 orchestrator: Hadiah & Anggaran Kampanye.
 * Pure shell that renders the reward form matching the campaign's reward model
 * (per views or per video) inside a structured card container.
 *
 * @returns The rendered step 4 card shell.
 */
function CampaignStep4() {
  const { campaign } = UseCampaignWizardContext();
  const isPerVideo = campaign?.rewardModel === 'PER_VIDEO';

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold tracking-tight">Hadiah & Anggaran</CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          {isPerVideo
            ? 'Tentukan harga per video, jumlah video yang dibutuhkan, dan jadwal kampanye.'
            : 'Tentukan tarif CPM, ambang batas penayangan minimum dan maksimum, serta total anggaran kampanye.'}
        </CardDescription>
      </CardHeader>

      <CardContent>{isPerVideo ? <CampaignFormStep4PerVideo /> : <CampaignFormStep4 />}</CardContent>
    </Card>
  );
}

export default CampaignStep4;
