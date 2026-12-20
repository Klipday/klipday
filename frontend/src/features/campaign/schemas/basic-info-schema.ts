import { z } from 'zod';

export const CAMPAIGN_TYPE_OPTIONS = ['PRODUCT', 'SERVICE', 'CONTENT'] as const;

export type CampaignTypeOption = (typeof CAMPAIGN_TYPE_OPTIONS)[number];

export const CAMPAIGN_TYPE_LABELS: Record<CampaignTypeOption, string> = {
  PRODUCT: 'Produk Fisik',
  SERVICE: 'Layanan / Jasa',
  CONTENT: 'Konten Digital',
};

// Mirrors the backend ContentFormat and RewardModel enums.
export const CONTENT_FORMAT_OPTIONS = ['CLIPPING', 'UGC'] as const;

export type ContentFormatOption = (typeof CONTENT_FORMAT_OPTIONS)[number];

export const CONTENT_FORMAT_LABELS: Record<ContentFormatOption, string> = {
  CLIPPING: 'Clipping',
  UGC: 'UGC',
};

export const CONTENT_FORMAT_DESCRIPTIONS: Record<ContentFormatOption, string> = {
  CLIPPING: 'Kreator memotong materi video dari Anda jadi klip pendek.',
  UGC: 'Kreator membuat konten orisinal sendiri tentang produk Anda.',
};

export const REWARD_MODEL_OPTIONS = ['CPM', 'PER_VIDEO'] as const;

export type RewardModelOption = (typeof REWARD_MODEL_OPTIONS)[number];

export const REWARD_MODEL_LABELS: Record<RewardModelOption, string> = {
  CPM: 'Bayar per Views (CPM)',
  PER_VIDEO: 'Bayar per Video',
};

export const REWARD_MODEL_DESCRIPTIONS: Record<RewardModelOption, string> = {
  CPM: 'Kreator dibayar untuk setiap 1.000 views terverifikasi.',
  PER_VIDEO: 'Kreator dibayar harga tetap untuk setiap video yang Anda setujui.',
};

export const CAMPAIGN_CATEGORY_OPTIONS = [
  'BEAUTY_SKINCARE',
  'FASHION_STYLE',
  'FOOD_BEVERAGE',
  'HEALTH_FITNESS',
  'TECHNOLOGY_GADGETS',
  'LIFESTYLE',
  'GAMING',
  'TRAVEL',
  'ENTERTAINMENT',
  'OTHER',
] as const;
export type CampaignCategoryOption = (typeof CAMPAIGN_CATEGORY_OPTIONS)[number];

export const CAMPAIGN_CATEGORY_LABELS: Record<CampaignCategoryOption, string> = {
  BEAUTY_SKINCARE: 'Kecantikan & Perawatan (Beauty & Skincare)',
  FASHION_STYLE: 'Fashion & Gaya (Fashion & Style)',
  FOOD_BEVERAGE: 'Makanan & Minuman (Food & Beverage)',
  HEALTH_FITNESS: 'Kesehatan & Kebugaran (Health & Fitness)',
  TECHNOLOGY_GADGETS: 'Teknologi & Gadget (Technology & Gadgets)',
  LIFESTYLE: 'Gaya Hidup (Lifestyle)',
  GAMING: 'Gaming',
  TRAVEL: 'Perjalanan & Wisata (Travel)',
  ENTERTAINMENT: 'Hiburan (Entertainment)',
  OTHER: 'Lainnya (Other)',
};

export const CAMPAIGN_PLATFORM_OPTIONS = ['TIKTOK', 'INSTAGRAM', 'YOUTUBE'] as const;

export type CampaignPlatformOption = (typeof CAMPAIGN_PLATFORM_OPTIONS)[number];

export const CAMPAIGN_PLATFORM_LABELS: Record<CampaignPlatformOption, string> = {
  TIKTOK: 'TikTok',
  INSTAGRAM: 'Instagram Reels',
  YOUTUBE: 'YouTube Shorts',
};

export const basicInfoSchema = z
  .object({
    contentFormat: z.enum(CONTENT_FORMAT_OPTIONS, {
      error: 'Pilih format kampanye yang valid.',
    }),
    rewardModel: z.enum(REWARD_MODEL_OPTIONS, {
      error: 'Pilih sistem pembayaran kreator yang valid.',
    }),
    title: z.string().trim().min(1, 'Judul kampanye wajib diisi.').max(100, 'Judul kampanye maksimal 100 karakter.'),
    description: z.string().trim().min(1, 'Deskripsi kampanye wajib diisi.').max(2000, 'Deskripsi kampanye maksimal 2000 karakter.'),
    campaignType: z.enum(CAMPAIGN_TYPE_OPTIONS, {
      error: 'Pilih jenis kampanye yang valid.',
    }),
    campaignCategory: z.enum(CAMPAIGN_CATEGORY_OPTIONS, {
      error: 'Pilih kategori kampanye yang valid.',
    }),
    thumbnailUrl: z
      .string()
      .trim()
      .min(1, 'URL thumbnail wajib diisi.')
      .url('Format URL thumbnail tidak valid.')
      .regex(/^https?:\/\//i, 'Format URL thumbnail tidak valid (harus diawali http:// atau https://).'),
    platforms: z
      .array(
        z.enum(CAMPAIGN_PLATFORM_OPTIONS, {
          error: 'Pilih platform yang valid.',
        })
      )
      .min(1, 'Pilih minimal satu platform promosi.'),
    mainMediaUrl: z
      .string()
      .trim()
      .min(1, 'URL tautan media utama wajib diisi.')
      .url('Format URL tautan media utama tidak valid.')
      .regex(/^https?:\/\//i, 'Format URL tautan media utama tidak valid (harus diawali http:// atau https://).'),
  })
  .refine((data) => data.contentFormat === 'UGC' || data.rewardModel === 'CPM', {
    message: 'Kampanye clipping hanya bisa dibayar per views (CPM).',
    path: ['rewardModel'],
  });

export type BasicInfoFormValues = z.infer<typeof basicInfoSchema>;
