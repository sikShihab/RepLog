import legsStudioImg from "@/assets/images/workout_legs_studio_1795938296547.jpg";
import logoMarkImg from "@/assets/images/setlog_volt_logo_1795938295457.jpg";
import mobilityHeroImg from "@/assets/images/workout_mobility_hero_1795938296701.jpg";
import pullStudioImg from "@/assets/images/workout_pull_studio_1795938296672.jpg";
import pushStudioImg from "@/assets/images/workout_push_studio_1795938296131.jpg";
import { WorkoutPlanType } from "@/types";

export const brandLogoSrc = logoMarkImg;
export const heroBannerSrc = mobilityHeroImg;

export const splitStudioMedia: Record<WorkoutPlanType, string> = {
  Push: pushStudioImg,
  Pull: pullStudioImg,
  Legs: legsStudioImg,
  "Full Body": mobilityHeroImg
};
