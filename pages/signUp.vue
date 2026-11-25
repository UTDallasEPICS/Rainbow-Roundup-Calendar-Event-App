<template>
  <div class="min-h-screen bg-white text-gray-900 dark:bg-white dark:text-gray-900">
    <form @submit.prevent="submitSignupForm"
      class="w-full max-w-xl mx-auto flex flex-col items-center justify-center bg-white p-6 sm:p-10 rounded-2xl">
      <h2 class="text-2xl sm:text-3xl font-extrabold text-center text-rr-navy mb-8">
        Hello and Welcome!
      </h2>

      <div class="space-y-6 w-full">
        <!-- First Name -->
        <div>
          <label class="block text-md font-semibold text-gray-800 mb-2">First Name</label>
          <input type="text" v-model="signupModel.firstname"
            class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky transition" />
        </div>

        <!-- Last Name -->
        <div>
          <label class="block text-md font-semibold text-gray-800 mb-2">Last Name</label>
          <input type="text" v-model="signupModel.lastname"
            class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky transition" />
        </div>

        <!-- Email -->
        <div>
          <label class="block text-md font-semibold text-gray-800 mb-2">Email</label>
          <input type="email" v-model="signupModel.email"
            class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky transition" />
        </div>

        <!-- Phone Number -->
        <div>
          <label class="block text-md font-semibold text-gray-800 mb-2">Phone Number</label>
          <input type="tel" v-model="signupModel.phoneNum"
            class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky transition" />
        </div>
      </div>

      <div class="py-3 w-full">
        <div>
          <label class="block text-md font-semibold text-gray-800 mb-2">Number of Kids</label>
          <input
            class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky transition"
            v-model.number="numberOfKids"
            type="number"
            min="0"
            max="50"
          />
        </div>

        <div class="py-3" v-for="(_, index) in birthYears" :key="index">
          <label class="block text-md font-semibold text-gray-800 mb-2">Kid {{ index + 1 }} Birth Year</label>
          <select v-model.number="birthYears[index]" class="w-full px-4 py-3 text-md rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-rr-sky transition">
            <option :value="null">
              Prefer not to answer
            </option>
            <option v-for="year in years" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </div>
      </div>

      <!-- Already have account -->
      <div class="text-md mt-6 text-center text-gray-600">
        <strong>
          Already have an account?
          <NuxtLink to="/login" class="text-rr-magenta hover:underline transition">
            Sign In
          </NuxtLink>
        </strong>
      </div>



      <!-- Register Button -->
      <button type="submit"
        class="mt-8 w-full sm:w-[300px] py-4 px-6 text-xl text-white font-semibold bg-rr-magenta hover:bg-rr-magentaDark transition rounded-2xl">
        Register
      </button>
      <!-- Success message -->
      <div v-if="successMessage" class="text-red-600 mt-4 text-center">
        {{ successMessage }}
      </div>

    </form>
  </div>
</template>

<script setup lang="ts">

const router = useRouter();
const numberOfKids = ref(0)
const birthYears = ref<number[]>([])

const currentYear = new Date().getFullYear()
const maxAge = 18
const maxKids = 50

const years = computed(() =>
  Array.from(
    { length: maxAge + 1 },
    (_, i) => currentYear - i
  )
)


const errors = ref({});
const successMessage = ref("");
const signupModel = ref({
  email: "",
  firstname: "",
  lastname: "",
  role: "USER",
  phoneNum: "",
  emailNotif: false,
});

const submitSignupForm = async () => {
  errors.value = {};
  signupModel.value.email = signupModel.value.email.toLowerCase();
  const userDataToSubmit = { ...signupModel.value };
  try {
    const { data, error } = await useFetch("/api/user", { // todo: change to $fetch
      method: "POST",
      body: userDataToSubmit,
      watch: false,
    });
    if (!error.value) {
      router.push("login");
      successMessage.value = "A verification email has been sent to your address. Please check your inbox to complete registration.";
    } else {
      successMessage.value = 'Signup failed, check that you do not already have an account';
      console.error("Error submitting signup form");
      errors.value = { error: "Signup failed." };
    }
  } catch (err) {
    console.error("Error submitting signup form", err);
    errors.value = { error: "Something went wrong during signup." };

  }
};

watch(numberOfKids, (count) => {
  const validCount = Math.min(maxKids, Math.max(0, count || 0));

  numberOfKids.value = validCount;
  
  birthYears.value = Array.from(
    { length: Math.max(0, count || 0)},
    (_,i) => birthYears.value[i] ?? new Date().getFullYear()
  )
})
</script>
