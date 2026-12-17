import { AboutLegalEditor } from '@/components/admin/AboutLegalEditor';
import { getAdminAboutAndLegalContent } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminAboutPage() {
  await requireSuperAdmin();
  const data = await getAdminAboutAndLegalContent();

  return (
    <AboutLegalEditor
      initialIntro={data.intro}
      initialFounder={data.founder}
      initialWhatWeTeach={data.whatWeTeach}
      initialMission={data.mission}
      initialVision={data.vision}
      initialPrivacy={data.privacyPolicy}
      initialDisclaimer={data.disclaimer}
    />
  );
}
