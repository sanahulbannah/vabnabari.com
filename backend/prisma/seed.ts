
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL পাওয়া যায়নি।");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

const demoContents = [
  {
    id: "demo-banner-1",
    type: "banner",
    title: "আপনার প্রতিদিনের কেনাকাটা হোক আরও সহজ",
    subtitle: "ফ্যাশন, খাবার ও প্রয়োজনীয় পণ্য এক জায়গায়",
    content: "বিশ্বস্ত পণ্য, সাশ্রয়ী দাম এবং সহজ ডেলিভারি। আপনার পছন্দের পণ্যটি আজই অর্ডার করুন।",
    imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8",
    buttonText: "এখনই কেনাকাটা করুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-banner-2",
    type: "banner",
    title: "নতুন কালেকশন চলে এসেছে",
    subtitle: "আপনার স্টাইল, আপনার পছন্দ",
    content: "নতুন ডিজাইন এবং আকর্ষণীয় কালেকশন থেকে বেছে নিন আপনার পছন্দের পণ্য।",
    imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b",
    buttonText: "কালেকশন দেখুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-promo-1",
    type: "promo",
    title: "প্রথম অর্ডারে বিশেষ ছাড়",
    subtitle: "নতুন ক্রেতাদের জন্য",
    content: "আপনার প্রথম কেনাকাটায় উপভোগ করুন বিশেষ ছাড়।",
    imageUrl: "https://images.unsplash.com/photo-1607082349566-187342175e2f",
    buttonText: "অর্ডার করুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-promo-2",
    type: "promo",
    title: "নতুন পণ্যে নতুন অভিজ্ঞতা",
    subtitle: "পছন্দের পণ্য এখন হাতের নাগালে",
    content: "ফ্যাশন, খাবার ও গ্যাজেটের আকর্ষণীয় পণ্য দেখুন।",
    imageUrl: "https://images.unsplash.com/photo-1472851294608-062f824d29cc",
    buttonText: "দেখুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-service-1",
    type: "service",
    title: "দ্রুত ডেলিভারি",
    subtitle: "আপনার ঠিকানায় পণ্য পৌঁছে যাবে",
    content: "সঠিক ঠিকানায় যত দ্রুত সম্ভব আপনার অর্ডার পৌঁছে দেওয়াই আমাদের লক্ষ্য।",
    phoneNumber: "",
    helpCenterUrl: "",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-service-2",
    type: "service",
    title: "নিরাপদ পেমেন্ট",
    subtitle: "সহজ ও নির্ভরযোগ্য পেমেন্ট ব্যবস্থা",
    content: "আপনার সুবিধামতো পেমেন্ট পদ্ধতি বেছে নিয়ে অর্ডার সম্পন্ন করুন।",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-service-3",
    type: "service",
    title: "কাস্টমার সাপোর্ট",
    subtitle: "প্রয়োজনে আমরা আছি আপনার পাশে",
    content: "অর্ডার বা পণ্য সম্পর্কে যেকোনো প্রয়োজনে আমাদের সঙ্গে যোগাযোগ করুন।",
    phoneNumber: "01XXXXXXXXX",
    helpCenterUrl: "/contact",
    status: "published",
    enabled: true,
    sortOrder: 3,
  },
  {
    id: "demo-category-1",
    type: "category",
    title: "পছন্দের ক্যাটাগরি থেকে কেনাকাটা করুন",
    subtitle: "আপনার প্রয়োজনীয় সবকিছু এক জায়গায়",
    content: "ফ্যাশন, খাবার এবং প্রযুক্তিপণ্যের কালেকশন দেখুন।",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-flash-1",
    type: "flashSale",
    title: "আজকের বিশেষ অফার",
    subtitle: "সীমিত সময়ের জন্য আকর্ষণীয় ছাড়",
    content: "নির্বাচিত পণ্যে বিশেষ মূল্য উপভোগ করুন। অফার শেষ হওয়ার আগেই অর্ডার করুন।",
    buttonText: "সব অফার দেখুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-featured-1",
    type: "featured",
    title: "জনপ্রিয় পণ্য",
    subtitle: "ক্রেতাদের পছন্দের পণ্যগুলো",
    content: "আমাদের জনপ্রিয় পণ্যগুলো এক নজরে দেখে নিন।",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-featured-2",
    type: "featured",
    title: "আপনার জন্য বাছাই করা",
    subtitle: "বিশেষ কিছু পণ্যের সংগ্রহ",
    content: "আপনার কেনাকাটাকে আরও সহজ করতে আমাদের নির্বাচিত পণ্য।",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-promobanner-1",
    type: "promoBanner",
    title: "স্টাইলিশ থাকুন প্রতিদিন",
    subtitle: "নতুন ফ্যাশন কালেকশন",
    content: "আপনার প্রতিদিনের সাজে যোগ করুন নতুনত্ব।",
    imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d",
    buttonText: "কেনাকাটা করুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-promobanner-2",
    type: "promoBanner",
    title: "প্রযুক্তি এখন আরও কাছে",
    subtitle: "দৈনন্দিন প্রয়োজনের গ্যাজেট",
    content: "প্রয়োজনীয় গ্যাজেট ও এক্সেসরিজ দেখুন।",
    imageUrl: "https://images.unsplash.com/photo-1498049794561-7780e7231661",
    buttonText: "গ্যাজেট দেখুন",
    buttonUrl: "/products",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-newarrivals-1",
    type: "newArrivals",
    title: "নতুন এসেছে",
    subtitle: "সর্বশেষ পণ্যগুলো দেখুন",
    content: "আমাদের নতুন পণ্যের কালেকশন থেকে আপনার পছন্দের পণ্যটি বেছে নিন।",
    status: "published",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "demo-newarrivals-2",
    type: "newArrivals",
    title: "সর্বশেষ কালেকশন",
    subtitle: "নতুন পণ্যের আপডেট",
    content: "নতুন পণ্য যুক্ত হওয়ার সঙ্গে সঙ্গে এখানে দেখতে পাবেন।",
    status: "published",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "demo-draft-1",
    type: "promo",
    title: "ঈদ উপলক্ষে বিশেষ অফার",
    subtitle: "প্রস্তুতি চলছে",
    content: "এই অফারটি পরে প্রকাশ করা হবে।",
    status: "draft",
    enabled: true,
    sortOrder: 3,
  },
] as const;

async function main() {
  for (const item of demoContents) {
    const { id, ...data } = item;

    await prisma.websiteContent.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
  }

  console.log(`${demoContents.length}টি demo content database-এ যুক্ত হয়েছে।`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
