<template>
    <div
        class="flex bg-[conic-gradient(at_50%_50%,theme(colors.brand.500),theme(colors.plum.500),theme(colors.rust.500),theme(colors.brand.500))] w-screen h-screen">
        <main class="flex-1">
            <slot />
        </main>
        <IpRestrictedModal />
    </div>
</template>