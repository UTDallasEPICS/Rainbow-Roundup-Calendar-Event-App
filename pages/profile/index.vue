<template>
  <!-- navigating back arrow -->
  <div class="px-6 py-4 inline-flex items-center text-zinc-700 hover:text-zinc-900 hover:cursor-pointer" @click="$router.back()">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      class="h-5 w-5 mr-2"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      stroke-width="2"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M15 19l-7-7 7-7"
      />
    </svg>
    <p>Back</p>
  </div>

  <!-- profile -->
  <div class="flex flex-col items-center">
    <h1 class="text-3xl font-bold text-rr-navy mt-6">
      <b>Account Settings</b>
    </h1>
    <!-- profile picture -->
    <div class="flex flex-col items-center mt-4 mb-6 gap-4">
      <img
        class="w-40 h-40 rounded-full object-cover"
        :src="imageUrl || profilePic || '/default-profile.png'"
        alt="Profile Page"
      />
    <div v-if="editMode" class="flex flex-col items-center mt-2">
      <label
        for="profile-upload"
        class="px-4 py-2 bg-gray-200 rounded-xl cursor-pointer hover:bg-gray-300 transition"
      >
        Choose File
      </label>

      <input
        id="profile-upload"
        type="file"
        accept="image/*"
        @change="handleFileChange"
        class="hidden"
      />

      <span class="text-sm text-gray-500 mt-2">
        {{ file?.name || "No file chosen" }}
      </span>
    </div>
    </div>
    <div v-if="profilePictureError" class="text-red-600 mt-4 text-center">
          {{ profilePictureError }}
        </div>
    <button
      class="mb-6 px-4 py-2 bg-rr-red text-white rounded-xl hover:bg-red-600 transition"
      @click="toggleEditMode"
      :disabled="!userData || saving"
    >
      {{ editMode ? "Save" : "Edit" }}
    </button>
    <p v-if="saveError" role="alert" class="mb-4 text-center text-red-600">{{ saveError }}</p>
    <div class="w-full max-w-sm mx-auto px-4 flex flex-col">
      <div class="w-full">
        <label class="block text-sm font-medium text-gray-700">First Name</label>
        <div class="flex space-x-6 mt-1 border-solid border-gray-700">
          <input
            type="text"
            id="first-name"
            v-model="firstName"
            :readonly="!editMode"
            :class="inputClass"
            class="w-full"
            ref="firstNameRef"
            @keydown.enter.prevent="focusNext(lastNameRef)"
          />
        </div>
      </div>

      <div class="w-full">
        <label class="block mt-4 text-sm font-medium text-gray-700"
          >Last Name</label
        >
        <div class="w-full max-w-sm flex space-x-6 mt-1 border-solid border-gray-700">
          <input
            type="text"
            id="last-name"
            v-model="lastName"
            :readonly="!editMode"
            :class="inputClass"
            class="w-full"
            ref="lastNameRef"
            @keydown.enter.prevent="focusNext(phoneNumberRef)"
          />
        </div>
      </div>

      <div class="w-full">
        <label class="block mt-4 text-sm font-medium text-gray-700"
          >Phone Number</label
        >
        <div class="flex space-x-6 mt-1 border-solid border-gray-700">
          <input
            type="tel"
            id="phone-number"
            v-model="phoneNum"
            :readonly="!editMode"
            :class="inputClass"
            class="w-full"
            ref="phoneNumberRef"
            @keydown.enter.prevent="focusNext(addressRef)"
          />
        </div>
      </div>

      <div class="w-full">
        <label class="block mt-4 text-sm font-medium text-gray-700"
          >Address</label
        >
        <div class="flex space-x-6 mt-1 border-solid border-gray-700">
          <input
            type="text"
            id="address"
            v-model="address"
            :readonly="!editMode"
            :class="inputClass"
            class="w-full"
            ref="addressRef"
            @keydown.enter.prevent="focusNext(emailRef)"
          />
        </div>
      </div>

      <div class="w-full">
        <label class="block mt-4 text-sm font-medium text-gray-700">Email</label>
        <div class="flex space-x-6 mt-1 border-solid border-gray-700">
          <input
            type="email"
            id="email"
            v-model="email"
            :readonly="true"
            :class="inputClass"
            class="w-full"
            ref="emailRef"
            @keydown.enter.prevent="toggleEditMode"
          />
        </div>
      </div>
      <div class="mt-6 w-full">
        <label class="block text-md font-semibold text-gray-800 mb-3">
          Kids
        </label>

        <p v-if="kids.length === 0" class="text-gray-500 mb-3">
          No kids added.
        </p>

        <div
          v-for="(kid, index) in kids"
          :key="index"
          class="mb-4"
        >
          <div class="flex items-center justify-between mb-2">
            <label class="text-sm font-medium text-gray-700">
              Kid {{ index + 1 }} Birth Year
            </label>

            <button
              v-if="editMode"
              type="button"
              class="text-red-500 hover:text-red-700"
              @click="removeKid(index)"
            >
              Remove
            </button>
          </div>

          <select
            v-model="kid.birthYear"
            :disabled="!editMode"
            class="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-rr-sky disabled:bg-gray-100 disabled:text-gray-600 disabled:cursor-not-allowed"
          >
            <option :value="null">
              Prefer not to answer
            </option>

            <option
              v-for="year in years"
              :key="year"
              :value="year"
            >
              {{ year }}
            </option>
          </select>
        </div>

        <button
          v-if="editMode && kids.length < maxKids"
          type="button"
          class="px-4 py-2 rounded-xl bg-rr-red text-white hover:bg-red-600 transition"
          @click="addKid"
        >
          + Add Kid
        </button>
      </div>
      <div>
        <label class="block mt-4 text-sm font-medium text-gray-700">Do you want to enable email notifications?</label>
        <div v-if="!editMode" class="flex space-x-6 mt-1 border-solid border-gray-700"> <!-- Run if not edit mode, can't edit toggle-->
          <input
            type="checkbox"
            id="emailNotif"
            v-model="emailNotif"
            :readonly="!editMode"
            :class="inputClass"
            ref="emailNotifRef"
            @click.stop.prevent="!editMode"
          />
        </div>
        <div v-if="editMode" class="flex space-x-6 mt-1 border-solid border-gray-700"> <!-- Run if edit mode, can edit toggle-->
          <input
            type="checkbox"
            id="emailNotif"
            v-model="emailNotif"
            :class="inputClass"
            ref="emailNotifRef"
          />
        </div>
        <label class="block mt-4 text-sm font-medium text-gray-700">Allow on device notifications?</label>
        <div v-if="!editMode" class="flex space-x-6 mt-1 border-solid border-gray-700"> <!-- Run if not edit mode, can't edit toggle-->
          <input
            type="checkbox"
            id="nativeNotif"
            v-model="nativeNotif"
            :readonly="!editMode"
            :class="inputClass"
            ref="nativeNotifRef"
            @click.stop.prevent="!editMode"
          />
        </div>
        <div v-if="editMode" class="flex space-x-6 mt-1 border-solid border-gray-700"> <!-- Run if edit mode, can edit toggle-->
          <input
            type="checkbox"
            id="nativeNotif"
            v-model="nativeNotif"
            :class="inputClass"
            ref="nativeNotifRef"
          />
        </div>
      </div>
    </div>
    <div v-if="editMode" class="mt-10 max-w-xl">
      <div class="bg-red-50 p-4 rounded-xl mb-4 border border-red-200">
        <div>
          <p class="text-md font-bold text-red-700">Delete this account?</p>
          <p class="text-sm text-red-500 mb-2">
            This action is permanent and cannot be undone.
          </p>
        </div>
        <button
          class="bg-rr-red hover:bg-red-600 text-white font-medium py-2 px-4 rounded-xl"
          @click="deleteAccount"
        >
          Delete
        </button>
      </div>
    </div>

    <div class="w-full flex flex-col items-center">
      <br />
      <button
        class="w-full max-w-sm mt-6 py-4 rounded-xl bg-rr-red text-white"
        @click="() => logout()"
      >
        Log Out
      </button>
    </div>
  </div>
</template>

<script  setup>
import { ref, computed } from "vue";
import { authClient } from "~/composables/auth";
const editMode = ref(false);
const saving = ref(false);
const saveError = ref("");
definePageMeta({
  ssr: false   // page will be rendered purely on the client. I put this here since it keeps trying to render server side, breaking the auth
})
const inputClass = computed(() =>
  editMode.value
    ? "px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 border border-gray-400"
    : "px-3 py-2 rounded-xl focus:outline-none bg-gray-100 text-gray-600 cursor-not-allowed"
);
const firstName = ref(null);
const lastName = ref(null);
const phoneNum = ref(null);
const address = ref(null);
const email = ref(null);
const profilePic = ref(null);
const emailNotif = ref(null);
const nativeNotif = ref(null);
const kids = ref([]);

const currentYear = new Date().getFullYear();
const maxAge = 18;
const maxKids = 50;

const years = computed(() => [...new Set([
  ...Array.from({ length: maxAge + 1 }, (_, i) => currentYear - i),
  ...kids.value.flatMap(kid => kid.birthYear == null ? [] : [kid.birthYear]),
])].sort((a, b) => b - a));

const loadKids = (demographic) => {
  kids.value = (demographic?.kids ?? []).map(({ id, birthDate }) => ({
    id,
    birthYear: birthDate ? new Date(birthDate).getUTCFullYear() : null,
  }));
};

const addKid = () => {
  if (kids.value.length >= maxKids) return;
  kids.value.push({
    birthYear: null
  });
};

const removeKid = (index) => {
  kids.value.splice(index, 1);
};


const { data: session } = await authClient.getSession();
const userData = ref(null);
const fetchUser = async () => { // This ensures that the api is called and the form filled only when the session is fully loaded
  try {

    const { user: response } = await $fetch(`/api/user/${session?.session.userId}`, {method: "GET"})
    userData.value = response;
    firstName.value = userData.value?.firstname;
    lastName.value = userData.value?.lastname;
    phoneNum.value = response.Demographic?.phoneNum ?? "";
    address.value = response.Demographic?.address ?? "";
    loadKids(response.Demographic);
    email.value = userData.value?.email;
    profilePic.value = userData?.value?.profilePic;
    emailNotif.value = userData?.value?.emailNotif;
    nativeNotif.value = userData?.value?.nativeNotif;
  } catch (e) {
    console.error('Failed to fetch user:', e)
    console.log("Redirecting cause not logged in")
  } finally {
    console.log("Loaded user")
  }
}
watchEffect(async () => {
  if (session) {
    console.log('Fetching session user:', session?.session.userId)
    await fetchUser()
    console.log('Fetched userData:', userData.value?.id)
  }
})

const file = ref(null);
const imageUrl = ref(null);

const firstNameRef = ref(null);
const lastNameRef = ref(null);
const phoneNumberRef = ref(null);
const addressRef = ref(null);
const emailRef = ref(null);
const profilePictureError = ref("")
function focusNext(refEl){
  refEl?.focus();
}

function previewImage(file) { // as File
  const reader = new FileReader();
  reader.onload = () => {
    imageUrl.value = reader.result; // as string
  };
  reader.readAsDataURL(file);
}

function handleFileChange(e) {
  const input = e.target ;
  const allowedTypes = ["image/jpeg", "image/png"];
  if (!input.files?.[0]) {
    return
  }
  if(input.files?.[0].size > 256 * 1024){
    profilePictureError.value = "Profile pictures should be under 256KB in size"
    return
  }
  if(!allowedTypes.includes(input.files?.[0].type)){
    profilePictureError.value = "Profile picture type unsupported, please use either jpeg or png"
    return
  }
  profilePictureError.value = ""
  file.value = input.files[0];
  previewImage(file.value);
}

async function uploadProfilePic(file) {
  if(!file?.name){
    return null
  }
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await $fetch("/api/user/profile_picture", {
      method: "POST",
      body: formData,
    });
      return res.fileUrl;
  } 
  catch {
    profilePictureError.value = res.error;
      throw new Error(res.error);
  }
}

const toggleEditMode = async () => {
  if (!userData.value || saving.value) return;
  if (editMode.value && !await saveAccount()) return;
  editMode.value = !editMode.value;
};

const deleteAccount = async () => {
  try {
    await $fetch(`/api/user/${session.session.userId}`, {
      method: "DELETE",
    });
    await authClient.signOut();
    window.location.href = '/'
  } catch (e) {
    return e;
  }
};
const logout = async () => {
  await authClient.signOut();
  window.location.href = '/login'
};

const saveAccount = async () => {
  saving.value = true;
  saveError.value = "";
  try {

    if (file.value) {
      profilePic.value = await uploadProfilePic(file.value);
    }

    const { user } = await $fetch(`/api/user/${session.session.userId}`, {
      method: "PUT",
      body: {
        firstname: firstName.value,
        lastname: lastName.value,
        phoneNum: phoneNum.value,
        address: address.value,
        profilePic: profilePic.value,
        emailNotif: emailNotif.value,
        nativeNotif: nativeNotif.value,
        kids: kids.value,
      },
    });
    loadKids(user.Demographic);
    return true;
  } catch (e) {
    console.error("Save failed", e);
    saveError.value = "Could not save your profile. Please try again.";
    return false;
  } finally {
    saving.value = false;
  }
};
</script>
