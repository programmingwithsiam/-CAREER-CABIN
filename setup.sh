#!/bin/bash
set -e

echo "Creating complete Study Platform structure..."

# Public
mkdir -p public/images public/icons public/logo

# App - Marketing
mkdir -p "src/app/(marketing)"/{about,facilities,pricing,membership,contact}

# App - Authentication
mkdir -p "src/app/(auth)"/{login,register,forgot-password}

# App - Student
mkdir -p src/app/student/{dashboard,planner,timer,analytics,bookings,courses,tests,profile}

# App - Admin
mkdir -p src/app/admin/{dashboard,students,seats,bookings,payments,settings}

# API
mkdir -p src/app/api

# Components
mkdir -p src/components/{ui,marketing,dashboard,booking,shared}

# Features
mkdir -p src/features/{auth,users,centers,seats,bookings,memberships,payments,study,learning}

# Libraries
mkdir -p src/lib/firebase
mkdir -p src/lib/{validations,utils}

# Other source directories
mkdir -p src/{hooks,types,constants}

# Firebase Functions
mkdir -p functions/src/{bookings,payments,memberships}

# Marketing pages
touch "src/app/(marketing)/page.tsx"
for p in about facilities pricing membership contact; do
  touch "src/app/(marketing)/$p/page.tsx"
done

# Auth pages
for p in login register forgot-password; do
  touch "src/app/(auth)/$p/page.tsx"
done

# Student pages
for p in dashboard planner timer analytics bookings courses tests profile; do
  touch "src/app/student/$p/page.tsx"
done

# Admin pages
for p in dashboard students seats bookings payments settings; do
  touch "src/app/admin/$p/page.tsx"
done

# Feature files
for feature in auth users centers seats bookings memberships payments study learning; do
  mkdir -p "src/features/$feature"
  touch "src/features/$feature/index.ts"
  touch "src/features/$feature/types.ts"
  touch "src/features/$feature/service.ts"
  touch "src/features/$feature/validation.ts"
done

# Components
for folder in ui marketing dashboard booking shared; do
  touch "src/components/$folder/index.ts"
done

# Firebase files
touch src/lib/firebase/{config.ts,client.ts,admin.ts}

# Utility files
touch src/lib/validations/index.ts
touch src/lib/utils/index.ts

# Shared files
touch src/hooks/index.ts
touch src/types/index.ts
touch src/constants/index.ts

# API placeholder
touch src/app/api/README.md

# Firebase Functions
touch functions/src/index.ts
touch functions/src/bookings/index.ts
touch functions/src/payments/index.ts
touch functions/src/memberships/index.ts
touch functions/package.json
touch functions/tsconfig.json

# Firebase root config
touch firestore.rules
touch firestore.indexes.json
touch storage.rules
touch firebase.json

# Environment and documentation
touch .env.example
touch README.md

# Print final structure
echo ""
echo "SUCCESS: All requested directories and files created!"
echo ""
tree -a -I 'node_modules|.next|.git|setup.sh' .

