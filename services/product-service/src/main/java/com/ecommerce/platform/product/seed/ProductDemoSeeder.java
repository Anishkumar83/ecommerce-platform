package com.ecommerce.platform.product.seed;

import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.repository.ProductImageRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;

/**
 * Development only: gives the demo sellers from party-service something to sell. Skips whatever exists.
 * Annotations such as @Profile do nothing on a bean declared in XML, so context.xml limits the profiles.
 */
@Slf4j
@Setter
@NoArgsConstructor
public class ProductDemoSeeder implements CommandLineRunner {

    private boolean enabled;
    private CategoryRepository categoryRepository;
    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;

    @Override
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        String[][] shelves = {{"WOMEN", "Women"}, {"MEN", "Men"}, {"SHOES", "Shoes"}, {"BAGS", "Bags & accessories"}, {"JEWELLERY", "Watches & jewellery"},
                {"HOME", "Home"}, {"AUDIO", "Audio"}, {"COMPUTERS", "Computers"}, {"OFFICE", "Office"}};
        for (int i = 0; i < shelves.length; i++) {
            String ref = "PCAT-" + shelves[i][0];
            String name = shelves[i][1];
            if (categoryRepository.findByReferenceId(ref).isEmpty() && !categoryRepository.nameTaken(name, null)) {
                categoryRepository.save(Category.builder().referenceId(ref).name(name).sortOrder(i + 1).activeCode("ACTV")
                        .createdBy("SYSTEM").updatedBy("SYSTEM").build());
            }
        }
        String alpha = "PTY-SELLER-001";
        String beta = "PTY-SELLER-002";
        seed("PRD-DEMO-01", alpha, "Seller Alpha", "PCAT-AUDIO", "AUR-01", "Aurora noise-cancelling headphones",
                "Quiet the train, the office or the plane. Soft cushions, 30 hours on one charge, and a button to let voices through.", "249.99", 84, 10, "ACTIVE");
        seed("PRD-DEMO-02", alpha, "Seller Alpha", "PCAT-OFFICE", "LUM-02", "Lumina writing desk",
                "A wide white top on solid trestle legs, with room for a screen, a lamp and your elbows. 140 by 70 cm.", "599.00", 12, 5, "ACTIVE");
        seed("PRD-DEMO-03", alpha, "Seller Alpha", "PCAT-COMPUTERS", "VRT-03", "Vortex mechanical keyboard",
                "Compact layout with switches you can swap, pastel keycaps, a metal frame and a cable you can unplug.", "129.50", 4, 10, "ACTIVE");
        seed("PRD-DEMO-05", beta, "Seller Beta", "PCAT-COMPUTERS", "ZEN-05", "Zenith 4K monitor",
                "27 inches of sharp 4K with colours set at the factory. One USB-C cable carries the picture and charges your laptop.", "799.00", 35, 8, "ACTIVE");
        seed("PRD-DEMO-06", beta, "Seller Beta", "PCAT-HOME", "HYD-06", "HydroFlow insulated bottle",
                "Keeps coffee hot for 8 hours and water cold for 24.", "44.95", 0, 20, "DRAFT");
        seed("PRD-DEMO-07", beta, "Seller Beta", "PCAT-AUDIO", "PUL-07", "Pulse bookshelf speaker",
                "Walnut sides, a fabric dome and enough low end for a living room. Sold one by one.", "189.00", 61, 15, "ACTIVE");
        seed("PRD-DEMO-08", beta, "Seller Beta", "PCAT-COMPUTERS", "NOV-08", "Nova wireless mouse",
                "Small, silent and precise. One battery lasts about a year.", "39.90", 7, 12, "ACTIVE");
        seed("PRD-DEMO-09", alpha, "Seller Alpha", "PCAT-HOME", "LMP-09", "Atelier task lamp",
                "A steel shade on a jointed arm. Points where you work and nowhere else.", "95.00", 40, 8, "ACTIVE");
        seed("PRD-DEMO-10", beta, "Seller Beta", "PCAT-MEN", "TEE-10", "Heavyweight white tee",
                "Dense cotton that keeps its shape, cut straight, with a collar that stays flat.", "38.00", 120, 20, "ACTIVE");
        seed("PRD-DEMO-11", alpha, "Seller Alpha", "PCAT-HOME", "STN-11", "Stoneware cup set",
                "Six hand-glazed cups in chalk and sand. No two are quite alike.", "62.00", 26, 6, "ACTIVE");
        seed("PRD-DEMO-12", beta, "Seller Beta", "PCAT-BAGS", "BCK-12", "Midnight day pack",
                "Water-shedding canvas, a padded laptop sleeve and one quick front pocket.", "110.00", 48, 10, "ACTIVE");
        seed("PRD-DEMO-13", alpha, "Seller Alpha", "PCAT-MEN", "SHR-13", "White poplin shirt",
                "Crisp cotton poplin with a soft collar that works with a tie or without.", "89.00", 64, 12, "ACTIVE");
        seed("PRD-DEMO-14", beta, "Seller Beta", "PCAT-WOMEN", "PNC-14", "Ivory fringed poncho",
                "Open-knit cotton with a hand-knotted fringe. Wear it over everything.", "118.00", 18, 5, "ACTIVE");
        seed("PRD-DEMO-15", alpha, "Seller Alpha", "PCAT-BAGS", "SUN-15", "Riviera round sunglasses",
                "Slim gold-tone frames with deep green lenses.", "155.00", 33, 8, "ACTIVE");
        seed("PRD-DEMO-16", beta, "Seller Beta", "PCAT-SHOES", "SNK-16", "Sand suede sneakers",
                "Suede and smooth leather on a cushioned rubber sole.", "130.00", 52, 10, "ACTIVE");
        seed("PRD-DEMO-17", alpha, "Seller Alpha", "PCAT-MEN", "BMB-17", "Terracotta bomber jacket",
                "A light shell with ribbed cuffs and a clean front. Made for the weeks between seasons.", "185.00", 21, 6, "ACTIVE");
        seed("PRD-DEMO-18", beta, "Seller Beta", "PCAT-JEWELLERY", "WTC-18", "Meridian leather watch",
                "A plain white dial, slim hands and a taupe leather strap.", "190.00", 29, 6, "ACTIVE");
        seed("PRD-DEMO-19", alpha, "Seller Alpha", "PCAT-HOME", "ARM-19", "Saffron armchair",
                "Deep seat, tapered oak legs and a wool cover the colour of saffron.", "480.00", 9, 3, "ACTIVE");
        seed("PRD-DEMO-20", beta, "Seller Beta", "PCAT-WOMEN", "TRS-20", "Pinstripe palazzo trousers",
                "High waist, very wide leg, and a stripe that makes them wider still.", "96.00", 37, 8, "ACTIVE");
        seed("PRD-DEMO-21", alpha, "Seller Alpha", "PCAT-SHOES", "MNK-21", "Double-monk leather shoes",
                "Burnished calf leather with two brass buckles.", "260.00", 16, 4, "ACTIVE");
        seed("PRD-DEMO-22", beta, "Seller Beta", "PCAT-JEWELLERY", "BRC-22", "Gold-tone link bracelet",
                "Chunky oval links with a hidden clasp.", "140.00", 24, 6, "ACTIVE");
        seed("PRD-DEMO-23", alpha, "Seller Alpha", "PCAT-WOMEN", "DRS-23", "Poppy belted tea dress",
                "A full skirt, a wrapped front and a woven belt. Moves beautifully.", "149.00", 31, 8, "ACTIVE");
        seed("PRD-DEMO-24", beta, "Seller Beta", "PCAT-MEN", "LTH-24", "Umber leather biker jacket",
                "Soft lambskin with an off-centre zip. Gets better every year.", "450.00", 5, 6, "ACTIVE");
        seed("PRD-DEMO-25", alpha, "Seller Alpha", "PCAT-HOME", "VAS-25", "Chalk ceramic vase",
                "A matte white body that looks finished with or without flowers.", "74.00", 22, 5, "ACTIVE");
        seed("PRD-DEMO-26", beta, "Seller Beta", "PCAT-BAGS", "CHN-26", "Blush chevron chain bag",
                "Smooth leather in blush with a contrast chevron and a silver-tone chain.", "275.00", 14, 4, "ACTIVE");
        seed("PRD-DEMO-27", alpha, "Seller Alpha", "PCAT-WOMEN", "ANK-27", "Mint embroidered anarkali",
                "Fine embroidery on a floor-length flare, with a matching sheer dupatta.", "240.00", 11, 4, "ACTIVE");
        seed("PRD-DEMO-28", beta, "Seller Beta", "PCAT-SHOES", "DRB-28", "Forest suede derbies",
                "Dark green suede, tonal laces and a stitched leather sole.", "195.00", 19, 5, "ACTIVE");
        seed("PRD-DEMO-29", alpha, "Seller Alpha", "PCAT-MEN", "STE-29", "Windowpane three-piece suit",
                "Mid-blue wool with a pale check. Jacket, waistcoat and trousers.", "620.00", 8, 3, "ACTIVE");
        seed("PRD-DEMO-30", beta, "Seller Beta", "PCAT-JEWELLERY", "PRL-30", "Pearl strand necklace",
                "Freshwater pearls, matched by hand, with a small jewelled clasp.", "420.00", 7, 3, "ACTIVE");
        seed("PRD-DEMO-31", alpha, "Seller Alpha", "PCAT-HOME", "SOF-31", "Emerald velvet sofa",
                "Three seats of deep green velvet on a low frame.", "1450.00", 4, 2, "ACTIVE");
        seed("PRD-DEMO-32", beta, "Seller Beta", "PCAT-WOMEN", "DRS-32", "Sky wrap maxi dress",
                "Light crepe that ties at the waist and catches every breeze.", "164.00", 27, 6, "ACTIVE");
        seed("PRD-DEMO-33", alpha, "Seller Alpha", "PCAT-MEN", "BLZ-33", "Camel wool blazer",
                "Unlined and soft in the shoulder, so it wears like a cardigan.", "310.00", 17, 5, "ACTIVE");
        seed("PRD-DEMO-34", beta, "Seller Beta", "PCAT-SHOES", "HEL-34", "Botanica court heels",
                "Painted flowers on satin, with a slim 10 cm heel.", "210.00", 13, 4, "ACTIVE");
        seed("PRD-DEMO-35", alpha, "Seller Alpha", "PCAT-WOMEN", "SRE-35", "Plum silk saree",
                "Woven silk in deep plum with a broad gold border. Blouse piece included.", "285.00", 15, 4, "ACTIVE");
        seed("PRD-DEMO-36", beta, "Seller Beta", "PCAT-JEWELLERY", "EAR-36", "Midnight blue drop earrings",
                "Square-cut blue stones in a bright double frame.", "360.00", 6, 3, "ACTIVE");
        seed("PRD-DEMO-37", alpha, "Seller Alpha", "PCAT-MEN", "STE-37", "Navy two-piece suit",
                "A sharp navy suit with a natural shoulder and a tapered leg.", "540.00", 12, 4, "ACTIVE");
        seed("PRD-DEMO-38", beta, "Seller Beta", "PCAT-BAGS", "STC-38", "Teal leather satchel",
                "Structured leather with a brass push lock and a strap you can take off.", "340.00", 10, 4, "ACTIVE");
        seed("PRD-DEMO-39", alpha, "Seller Alpha", "PCAT-WOMEN", "GWN-39", "Amethyst evening gown",
                "Off the shoulder, close through the waist, and made for one very good evening.", "320.00", 9, 3, "ACTIVE");
        seed("PRD-DEMO-40", beta, "Seller Beta", "PCAT-JEWELLERY", "RNG-40", "Halo solitaire ring",
                "A round centre stone circled by smaller ones, on a split band.", "980.00", 5, 2, "ACTIVE");
        seed("PRD-DEMO-41", alpha, "Seller Alpha", "PCAT-WOMEN", "COT-41", "Bordeaux wool coat",
                "A long, double-faced wool coat with a deep collar.", "395.00", 14, 4, "ACTIVE");
    }

    private void seed(String ref, String seller, String sellerName, String category, String sku, String name, String description, String price, int stock, int low, String status) {
        Product existing = productRepository.findByReferenceId(ref).orElse(null);
        if (existing != null) {
            addImage(existing, ref);
            return;
        }
        Category shelf = categoryRepository.findByReferenceId(category).orElse(null);
        if (shelf == null || productRepository.skuTaken(seller, sku, null)) {
            return;
        }
        Product product = productRepository.save(Product.builder().referenceId(ref).sellerPartyReferenceId(seller).sellerName(sellerName)
                .categoryId(shelf.getId()).sku(sku).name(name).description(description).price(new BigDecimal(price))
                .currencyCode("USD").lowStockThreshold(low).statusCode(status).createdBy("SYSTEM").updatedBy("SYSTEM").build());
        if (stock > 0) {
            productRepository.adjustStock(product.getId(), stock, "SYSTEM");
            productRepository.addMovement(product.getId(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), stock, "RECEIVED", "First delivery", "SYSTEM");
        }
        addImage(product, ref);
        log.info("Seeded demo product {}", ref);
    }

    private void addImage(Product product, String ref) {
        if (!productImageRepository.findReferences(List.of(product.getId())).isEmpty()) {
            return;
        }
        for (String picture : List.of(ref, ref + "-2")) {
            try (InputStream file = getClass().getResourceAsStream("/demo-images/" + picture + ".webp")) {
                if (file != null) {
                    productImageRepository.add(product.getId(), picture + "-PHOTO", "image/webp", file.readAllBytes(), "SYSTEM");
                }
            } catch (IOException ex) {
                log.warn("No picture for demo product {}: {}", ref, ex.getMessage());
            }
        }
    }
}
