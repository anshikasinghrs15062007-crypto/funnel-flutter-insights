# Funnel Flutter Insights

Build a full-featured, production-grade Product Analytics & User Intelligence Dashboard web application called "ProductPulse" using React, Tailwind CSS, Lucide React icons, and Recharts. Design it as a flagship portfolio project for a Product Analyst resume, focusing on clean SaaS aesthetics (similar to Linear, Amplitude, and PostHog).

1. Visual Design & Layout:
Theme: Crisp light mode (#F8FAFC background, pure white #FFFFFF cards with subtle 1px solid #E2E8F0 borders, and deep slate/indigo #4F46E5 primary accents with emerald #10B981 and rose #F43F5E status indicators).
Navigation: Persistent left sidebar with navigation tabs: Executive Overview, Funnel & Drop-off, Retention Cohorts, A/B Experimentation, and SQL & Event Explorer.
Top Control Bar: Global interactive filters that dynamically update the dashboard data: Date Range (Last 7 Days, Last 30 Days, Quarter to Date), User Segment (All Users, Free Tier, Pro Plan, Enterprise), and Platform (All, Web, iOS, Android), plus a button to "Upload CSV / Load Sample Dataset" and "Export Executive Summary".

2. Core Interactive Views & Features:

View 1: Executive Overview
4 KPI Metric Cards with sparklines and percentage delta badges: Daily Active Users (DAU), D30 Retention Rate, Trial-to-Paid Conversion, and Net Revenue Retention (NRR).
Main Area/Line Chart: Multi-series DAU vs. WAU stickiness trend over time with interactive tooltips.
Feature Adoption Matrix: Horizontal bar chart showing top product features ranked by adoption rate and impact on retention.
Automated Product Insights Box: A clean callout card highlighting 3 data-backed takeaways (e.g., "Users who complete onboarding step 3 within 24h show a 2.4x higher 30-day retention rate").

View 2: Funnel & Drop-off Analysis
Interactive 5-stage conversion funnel (Landing Page Visit -> Account Created -> Onboarding Completed -> Core Action Taken -> Upgraded to Paid).
Show step-to-step conversion %, overall conversion %, and exact drop-off counts between each stage.
Allow toggling a "Compare Segments" mode (e.g., comparing Organic Search vs. Paid Social side-by-side in the funnel) and clicking any stage to see top drop-off reasons.

View 3: Retention Cohorts
An interactive Weekly Cohort Retention Heatmap Table (Week 0 through Week 8 across 8 weekly signup cohorts).
Color-code cells dynamically based on retention percentage intensity (darker indigo for higher retention, lighter tint for lower retention).
Include a retention curve line chart below the heatmap comparing the average retention curve against top-performing cohorts.

View 4: A/B Experimentation Hub
Interactive Statistical Significance Calculator: Sliders/inputs for Control Visitors, Control Conversions, Variant Visitors, and Variant Conversions that calculate lift %, Z-score, p-value, confidence interval, and display a clear "Ship Variant", "Keep Control", or "Needs More Sample Size" badge in real time.
Active Experiments Table: List 4 realistic product experiments (e.g., "One-Click SSO Onboarding", "AI Template Suggestions", "Annual Pricing Default") with status, primary metric, guardrail metric impact, and lift %.

View 5: SQL & Event Explorer (Analyst Workbench)
A split-pane view with a simulated SQL Query Editor (pre-loaded with 3 clickable preset queries like "Calculate D7 Retention by Acquisition Channel" and "Identify Power Users via Window Functions") and a Run Query button that outputs a clean, sortable data table with query execution time.
Custom CSV Uploader: Allow users to upload any .csv file (using PapaParse or custom parser) to automatically preview columns, summary statistics (null counts, unique values, averages), and auto-generate a quick distribution chart.

3. Technical & Polish Details:
Ensure all charts are responsive, smoothly animated, and populated with realistic B2B SaaS product telemetry data.
Make every filter, tab, and interactive calculator genuinely functional—no dead buttons or placeholder alerts.
Include a subtle footer or info modal titled "Methodology & Metrics Glossary" defining DAU/MAU Stickiness, Cohort Retention, Guardrail Metrics, and Statistical Power so recruiters reviewing the project see strong product analytics domain knowledge.

4. Interactive Product Analyst Case Study Mode:
Add an interactive 'Product Analyst Case Study Mode' drawer that walks a visitor through a real business scenario using this dashboard's data—showing the Problem Statement, Hypothesis, Funnel/Cohort Findings, A/B Test Result, and Final Product Recommendation.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3a1dc1a0-1b79-409b-933d-7081ca893f30).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
