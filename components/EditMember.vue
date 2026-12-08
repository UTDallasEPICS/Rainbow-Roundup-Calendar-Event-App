<template>


<!-- window -->
    <div
    class="z-40 fixed top-0 right-0 min-h-screen flex w-full items-center justify-center p-4 sm:p-6 font-sans overflow-y-auto"
    >
        <!-- background -->
        <div
            class="fixed top-0 right-0 z-30 h-full w-full bg-black/70 backdrop-blur-sm" @click="closeWindow()"
        />
    
        <div
        class="z-50 w-full max-w-xl bg-white rounded-2xl shadow-md relative overflow-auto max-h-[70vh]"
        >
            <div class="absolute top-4 right-4 flex space-x-2 z-10">
                    <button @click="closeWindow()">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                            <path d="M376.6 84.5c11.3-13.6 9.5-33.8-4.1-45.1s-33.8-9.5-45.1 4.1L192 206 56.6 43.5C45.3 29.9 25.1 28.1 11.5 39.4S-3.9 70.9 7.4 84.5L150.3 256 7.4 427.5c-11.3 13.6-9.5 33.8 4.1 45.1s33.8 9.5 45.1-4.1L192 306 327.4 468.5c11.3 13.6 31.5 15.4 45.1 4.1s15.4-31.5 4.1-45.1L233.7 256 376.6 84.5z"/>
                        </svg>
                    </button>
            </div>


            <div class="p-6 space-y-6">
                <!-- title -->
                <div>
                    <h1 v-if="isNew" class="w-full text-xl font-semibold text-gray-800">Add Member</h1>
                    <h1 v-else class="w-full text-xl font-semibold text-gray-800">Edit Member</h1>
                </div>

                <!-- name -->
                <div>
                    <div class="grid grid-cols-3">
                        <div class="col-span-2">
                            <h2 class="w-full text-lg font-semibold text-gray-800">Name</h2>
                            <input v-model="editedMember.name" placeholder="Member Name" class="w-3/4 border border-gray-300 p-1 rounded">
                            </input>
                        </div>
                    </div>
                </div>

                <!-- role -->
                <div>
                    <div class="grid grid-cols-3">
                        <div class="col-span-2">
                            <h2 class="w-full text-lg font-semibold text-gray-800">Role</h2>
                            <input v-model="editedMember.role" placeholder="Member Role" class="w-3/4 border border-gray-300 p-1 rounded">
                            </input>
                        </div>
                    </div>
                </div>

                <!-- description -->
                <div>
                    <h2 class="w-full text-lg font-semibold text-gray-800">Description</h2>
                    <textarea v-model="editedMember.description" placeholder="Member Description" rows="3" class="w-full border border-gray-300 p-1 rounded"/>
                </div>

                <!-- picture -->
                <div>
                    <h2 class="w-full text-lg font-semibold text-gray-800">Picture</h2>
                    <div class="relative size-32">
                        <img v-if="picturePreview" :src="picturePreview" alt="Member picture preview" class="size-full rounded-full object-cover">
                        <label v-else for="member-photo-upload" class="flex size-full cursor-pointer items-center justify-center rounded-full border-4 border-dashed border-gray-300 text-center text-gray-500">
                            + Add Photo
                        </label>
                        <button v-if="picturePreview" type="button" :disabled="isSaving" class="absolute right-0 top-0 flex size-7 items-center justify-center rounded-full bg-white text-gray-700 shadow" @click="removePicture">
                            <span>×</span>
                        </button>
                        <input id="member-photo-upload" type="file" accept="image/jpeg,image/png,image/webp,image/gif" :disabled="isSaving" class="sr-only" @change="handleFileChange">
                    </div>
                    <p class="mt-2 text-sm text-gray-500">Save to apply picture changes.</p>
                </div>
                
                <!-- manage buttons -->
                 <div class="w-full flex justify-center gap-4">
                    <button :disabled="isSaving" class="bg-lime-300 px-4 py-2 mx-1 rounded hover:bg-lime-400 cursor-pointer transition disabled:opacity-50" @click="saveChanges()">
                        Save
                    </button>
                    <button v-if="!isNew" class="bg-gray-300 px-4 py-2 mx-1 rounded hover:bg-gray-400 cursor-pointer transition" @click="cancelEdit()">
                        Revert
                    </button>
                    <button v-else class="bg-gray-300 px-4 py-2 mx-1 rounded hover:bg-gray-400 cursor-pointer transition" @click="closeWindow()">
                        Cancel
                    </button>
                 </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { FetchError } from "ofetch";

interface Member {
    id: string;
    name: string;
    role: string;
    description: string;
    picture: string | null;
}

const props = defineProps<{
    member: Member;
}>();

const emit = defineEmits<{
    closeWindow: [];
    memberCreated: [member: Member];
    memberUpdated: [member: Member];
}>();

const selectedPhoto = ref<File | null>(null);
const selectedPhotoUrl = ref("");
const pictureRemoved = ref(false);
const isSaving = ref(false);
const createdMember = ref<Member | null>(null);
const savedMember = ref<Member | null>(null);
const picturePreview = computed(() => selectedPhotoUrl.value || (pictureRemoved.value ? "" : props.member.picture || ""));

const clearSelectedPhoto = () : void => {
    if (selectedPhotoUrl.value) URL.revokeObjectURL(selectedPhotoUrl.value);
    selectedPhoto.value = null;
    selectedPhotoUrl.value = "";
};

const handleFileChange = (event: Event) : void => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement)) return;

    const file = input.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        alert("Only JPEG, PNG, WebP, and GIF images are allowed.");
    } else if (file.size > 5 * 1024 * 1024) {
        alert("Picture must be 5 MB or smaller.");
    } else {
        clearSelectedPhoto();
        selectedPhoto.value = file;
        selectedPhotoUrl.value = URL.createObjectURL(file);
        pictureRemoved.value = false;
    }
    input.value = "";
};

const removePicture = () : void => {
    clearSelectedPhoto();
    pictureRemoved.value = true;
};

onUnmounted(clearSelectedPhoto);

const isNew = computed(() => {
    if (!props.member || props.member.id == "") {
        return true
    }
    return false
})

const editedMember = reactive({
    id: props.member.id,
    name: props.member.name,
    role: props.member.role,
    description: props.member.description,
});
const closeWindow = () : void => {
    if (isSaving.value) return;
    if (createdMember.value) emit("memberCreated", savedMember.value || createdMember.value);
    else if (savedMember.value) emit("memberUpdated", savedMember.value);
    clearSelectedPhoto();
    emit("closeWindow");
};

const saveChanges = async () : Promise<void> => {
    if (isSaving.value) return;
    isSaving.value = true;
    try {
        let member : Member;
        const memberId = createdMember.value?.id || props.member.id;
        if (memberId) {
            member = await $fetch<Member>(`/api/aboutUs/${memberId}`, {
                method: "PUT",
                body: editedMember
            });
        }
        else {
            member = await $fetch<Member>(`/api/aboutUs/`, {
                method: "POST",
                body: editedMember
            });
            createdMember.value = member;
        }
        savedMember.value = member;

        if (selectedPhoto.value) {
            const form = new FormData();
            form.append("file", selectedPhoto.value);
            member = await $fetch<Member>(`/api/aboutUs/${member.id}/picture`, { method: "POST", body: form });
        } else if (pictureRemoved.value && member.picture) {
            member = await $fetch<Member>(`/api/aboutUs/${member.id}/picture`, { method: "DELETE" });
        }
        savedMember.value = member;

        props.member.name = editedMember.name
        props.member.role = editedMember.role
        props.member.description = editedMember.description
        props.member.picture = member.picture || "";
        if (createdMember.value) emit("memberCreated", member);
        else emit("memberUpdated", member);
        clearSelectedPhoto();
        emit("closeWindow");
        
    }
    catch (error) {
        console.error("Error saving changes:", error);

        if (error instanceof FetchError) {
            alert(
                error.data?.statusMessage ||
                error.message ||
                "Error saving changes. Please try again."
            );
        } else if (error instanceof Error) {
            alert(error.message);
        } else {
            alert("Error saving changes. Please try again.");
        }
    } finally {
        isSaving.value = false;
    }
};

const cancelEdit = async () : Promise<void> => {
    editedMember.id = props.member.id
    editedMember.name = props.member.name
    editedMember.role = props.member.role
    editedMember.description = props.member.description
    clearSelectedPhoto();
    pictureRemoved.value = false;
};


</script>
