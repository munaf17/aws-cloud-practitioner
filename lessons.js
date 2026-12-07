/**
 * AWS Cloud Practitioner Study Hub — Editable Lessons Registry
 * -------------------------------------------------------------
 * HOW TO ADD A NEW LESSON:
 * 1. Create a new folder in this directory, e.g. `lesson_2/`, with its own `index.html`.
 * 2. Copy one of the lesson objects below, update `id`, `number`, `folder`, `href`,
 *    `title`, `subtitle`, `domains`, `topics`, and set `status: "published"`.
 * 3. Save this file — the Home Page cards, filters, and lesson counts update automatically!
 */
window.AWS_LESSONS = [
  {
    id: "lesson-1",
    number: "01",
    folder: "lesson_1",
    href: "lesson_1/index.html",
    status: "published",
    title: "Cloud Basics and AWS",
    subtitle: "Cloud computing definition, deployment models, 6 advantages, Regions/AZs/Edge Locations, HA vs. Fault Tolerance, and the Shared Responsibility Model.",
    duration: "~35 min + 12-Q Quiz",
    interactiveCount: "6 Interactive Figures • 12 Exam Qs",
    progressStorageKey: "aws-foundations-reviewed-modules",
    totalModules: 7,
    domains: ["Domain 1: Cloud Concepts", "Domain 2: Security & Compliance", "Domain 3: Cloud Technology"],
    domainKeys: ["d1", "d2", "d3"],
    topics: [
      "Cloud-Based, On-Premises & Hybrid Models",
      "6 Advantages & CapEx vs. OpEx",
      "Regions, AZs (<100 km), Data Centers & Edge PoPs",
      "Multi-AZ & Multi-Region Failover",
      "Shared Responsibility (OF vs. IN the Cloud)"
    ]
  }
  /*
   * TEMPLATE FOR LESSON 2 (uncomment and customize when `lesson_2/index.html` is ready):
   *
   * ,{
   *   id: "lesson-2",
   *   number: "02",
   *   folder: "lesson_2",
   *   href: "lesson_2/index.html",
   *   status: "published",
   *   title: "IAM, Compute & Core Networking (EC2, Lambda, VPC)",
   *   subtitle: "Identity and Access Management, compute options, and virtual private cloud fundamentals.",
   *   duration: "~40 min + Quiz",
   *   interactiveCount: "Interactive Labs + Quiz",
   *   domains: ["Domain 2: Security & Compliance", "Domain 3: Cloud Technology"],
   *   domainKeys: ["d2", "d3"],
   *   topics: ["IAM Users, Groups, Roles & MFA", "EC2, Lambda, ECS/EKS", "VPC, Subnets & Security Groups"]
   * }
   */
];

window.CLF_C02_DOMAINS = [
  {
    key: "d1",
    code: "Domain 1",
    name: "Cloud Concepts",
    weight: 24,
    colorVar: "var(--cloud-blue)",
    summary: "Benefits of the AWS Cloud, cloud economics (CapEx to OpEx, economies of scale), deployment models (Cloud, Hybrid, On-premises), Cloud Adoption Framework (CAF), and the 6 pillars of the AWS Well-Architected Framework.",
    services: ["Well-Architected Framework", "AWS CAF", "Cloud Migration Strategies"]
  },
  {
    key: "d2",
    code: "Domain 2",
    name: "Security and Compliance",
    weight: 30,
    colorVar: "var(--accent-strong)",
    summary: "AWS Shared Responsibility Model, AWS Cloud security, governance and compliance concepts, IAM access management (users, groups, roles, MFA, least privilege), and core security services.",
    services: ["AWS IAM", "AWS Shield", "AWS WAF", "Amazon GuardDuty", "AWS KMS", "AWS Artifact"]
  },
  {
    key: "d3",
    code: "Domain 3",
    name: "Cloud Technology and Services",
    weight: 34,
    colorVar: "var(--ok-color)",
    summary: "Largest exam domain: AWS Global Infrastructure, compute, storage, databases, networking, deployment/provisioning methods, and foundational AI/ML & analytics awareness.",
    services: ["EC2 & Lambda", "S3, EBS & EFS", "RDS & DynamoDB", "VPC & Route 53", "CloudFront", "Amazon Bedrock"]
  },
  {
    key: "d4",
    code: "Domain 4",
    name: "Billing, Pricing, and Support",
    weight: 12,
    colorVar: "var(--domain-4-color)",
    summary: "Comparing AWS pricing models (On-Demand, Spot, Reserved Instances, Savings Plans), account structures and cost management tools, and AWS Support plans.",
    services: ["AWS Organizations", "AWS Cost Explorer", "AWS Budgets", "Pricing Calculator", "AWS Trusted Advisor", "Support Plans"]
  }
];
