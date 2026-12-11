<template>
    <div v-if="loading" class="w-full min-h-[180px] flex items-center justify-center">
        <UiLoader />
    </div>
    <div v-if="!loading" class="grid grid-cols-12 gap-4 items-start">
        <div class="col-span-12 w-full flex gap-1 flex-col items-start">
            <label class="text-md text-white/80" for="Department Name">
                Category Name:
            </label>
            <FormInput class="w-full" v-model="name" prepend-icon="lucide:git-fork" color="#fff" size="lg" rounded="lg"
                placeholder="Category Name" />
        </div>
        <div class="col-span-12 w-full flex gap-1 flex-col items-start">
            <label class="text-md text-white/80" for="Department Code">Description: (Optional)</label>
            <FormTextArea v-model="description" placeholder="Write a description..." color="#fff" rounded="lg" :rows="3"
                :autoresize="true" clearable />
        </div>
        <div class="col-span-12 w-full flex gap-1 flex-col items-start">
            <label class="text-md text-white/80" for="Employment Type">Employment Type</label>
            <FormSelect class="w-full" color="#fff" size="lg" rounded="lg" v-model="employment_type"
                :options="employmentTypeOptions" placeholder="Select employment type" searchable clearable />
            <div class="mt-2 flex w-full gap-2">
                <FormInput class="flex-1" v-model="customEmploymentType" color="#fff" size="md" rounded="lg" placeholder="Or type custom employment type" />
                <UiButton size="sm" color="#4aff7a" text="Use" prepend-icon="ion:checkmark" @click="applyCustomEmploymentType" :disabled="!customEmploymentType?.trim()" />
            </div>
            <p class="mt-1 text-[11px] text-white/45">Pick from list or enter a custom type.</p>
        </div>
        <div class="col-span-12 sm:col-span-4 w-full flex gap-2 flex-col items-start">
            <label class="text-md text-white/80" for="Designation Level">
                Active:
            </label>
            <UiSwitch v-model="is_active" color="#fff" />
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useEmpCategoryStore } from '../../stores/organization/empCategory.store';
import { useAuthStore } from '../../stores/shared/auth.store';
import { storeToRefs } from 'pinia';

const props = defineProps({
    show: { type: Boolean, default: false },
})

const empCategoryStore = useEmpCategoryStore();
const authStore = useAuthStore();

const loading = ref(false);
const customEmploymentType = ref('')

const baseEmploymentTypeOptions = [
    { value: 'PROBATION', label: 'Probation' },
    { value: 'INTERNSHIP', label: 'Internship' },
    { value: 'TRAINEE', label: 'Trainee' },
    { value: 'CONTRACT', label: 'Contract' },
    { value: 'PERMANENT', label: 'Permanent' },
]
const employmentTypeOptions = computed(() => {
    const cur = (employment_type.value || '').toString().trim()
    if (!cur) return baseEmploymentTypeOptions
    const exists = baseEmploymentTypeOptions.some(o => o.value.toLowerCase() === cur.toLowerCase())
    return exists ? baseEmploymentTypeOptions : [{ value: cur, label: cur }, ...baseEmploymentTypeOptions]
})

const {
    name,
    description,
    is_active,
    employment_type,
    empCategoryId,
} = storeToRefs(empCategoryStore);

onMounted(async () => {
    loading.value = true
    empCategoryStore.organization_id = authStore.organization
    setTimeout(() => {
        loading.value = false
    }, 1000);
});

function normalizeEmploymentType(v) {
    const raw = (v || '').toString().trim()
    if (!raw) return 'PROBATION'
    const match = baseEmploymentTypeOptions.find(o => o.value.toLowerCase() === raw.toLowerCase() || o.label.toLowerCase() === raw.toLowerCase())
    if (match) return match.value
    return raw.replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '').toUpperCase().slice(0, 40) || 'PROBATION'
}
function applyCustomEmploymentType() {
    const v = normalizeEmploymentType(customEmploymentType.value)
    if (!v) return
    employment_type.value = v
    customEmploymentType.value = ''
}

const saveCategory = async () => {
    loading.value = true
    try {
        if (!name.value || !name.value.trim()) {
            return
        }
        const { $api } = useNuxtApp()
        const employmentType = normalizeEmploymentType(employment_type.value)
        if (empCategoryId.value) {
            await $api.put(`/employee-categories/${empCategoryId.value}`, {
                name: name.value.trim(),
                description: description.value,
                is_active: is_active.value,
                employment_type: employmentType,
            })
        } else {
            await $api.post('/employee-categories', {
                organization_id: empCategoryStore.organization_id,
                name: name.value.trim(),
                description: description.value,
                is_active: is_active.value,
                employment_type: employmentType,
            })
        }
    } catch (err) {
        console.error('Failed to save category:', err)
    } finally {
        loading.value = false
    }
}

const closeForm = () => {
    name.value = null
    description.value = null
    is_active.value = true
    employment_type.value = 'PROBATION'
    empCategoryId.value = null
    customEmploymentType.value = ''
}

watch(() => props.show, (val) => {
    if (!val) {
        closeForm()
    }
})
</script>