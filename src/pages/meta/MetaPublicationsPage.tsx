import { MetaModuleLayout } from "@/components/meta/MetaModuleLayout";
import { SocialPostsBoard } from "@/components/meta/social/SocialPostsBoard";
import { SocialPublishingConnectionCard } from "@/components/meta/social/SocialPublishingConnectionCard";

export default function MetaPublicationsPage() {
  return (
    <MetaModuleLayout>
      <div className="space-y-6">
        <SocialPublishingConnectionCard />
        <SocialPostsBoard />
      </div>
    </MetaModuleLayout>
  );
}
